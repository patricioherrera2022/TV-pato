package com.tvpato.tv.player

import android.view.ViewGroup
import android.widget.FrameLayout
import androidx.annotation.OptIn
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.FormatListBulleted
import androidx.compose.material.icons.automirrored.filled.VolumeOff
import androidx.compose.material.icons.automirrored.filled.VolumeUp
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.DefaultHttpDataSource
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.hls.HlsMediaSource
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
import androidx.media3.ui.AspectRatioFrameLayout
import androidx.media3.ui.PlayerView
import com.tvpato.tv.data.Channel
import com.tvpato.tv.data.ChannelEpg
import com.tvpato.tv.data.TvPatoApi
import com.tvpato.tv.ui.ChannelLogoBox
import com.tvpato.tv.ui.TvPatoColors
import kotlinx.coroutines.delay

@OptIn(UnstableApi::class)
@Composable
fun NativeTvPlayer(
    channel: Channel?,
    epg: ChannelEpg?,
    api: TvPatoApi,
    isFavorite: Boolean,
    isFullscreen: Boolean,
    playPauseToggleSignal: Int,
    onToggleFavorite: (Channel) -> Unit,
    onPrevChannel: () -> Unit,
    onNextChannel: () -> Unit,
    onToggleFullscreen: () -> Unit,
    modifier: Modifier = Modifier,
    channels: List<Channel> = emptyList(),
    epgMap: Map<String, ChannelEpg> = emptyMap(),
    onSelectChannel: ((Channel) -> Unit)? = null,
) {
    val context = LocalContext.current

    var isPlaying by remember { mutableStateOf(true) }
    var isBuffering by remember { mutableStateOf(false) }
    var isMuted by remember { mutableStateOf(false) }
    var errorMsg by remember { mutableStateOf<String?>(null) }
    var showOverlay by remember { mutableStateOf(true) }
    var showChannelDrawer by remember { mutableStateOf(false) }
    var mirrorIdx by remember(channel?.id) { mutableIntStateOf(0) }
    var useProxy by remember(channel?.id) { mutableStateOf(false) }
    var retryCounter by remember(channel?.id) { mutableIntStateOf(0) }

    val channelNumber = remember(channels, channel?.id) {
        if (channel == null) 0 else channels.indexOfFirst { it.id == channel.id } + 1
    }

    val candidateUrls = remember(channel?.id) {
        if (channel == null) emptyList()
        else buildList {
            add(channel.url)
            addAll(channel.backupUrls)
        }.distinct()
    }

    val activeUrl = remember(candidateUrls, mirrorIdx, useProxy, channel?.headers) {
        val raw = candidateUrls.getOrNull(mirrorIdx) ?: return@remember null
        if (useProxy) api.buildProxyUrl(raw, channel?.headers) else raw
    }

    val exoPlayer = remember {
        ExoPlayer.Builder(context).build().apply {
            playWhenReady = true
        }
    }

    // Pop up OSD automatically whenever the channel changes (cable-box / Flow feel!)
    LaunchedEffect(channel?.id) {
        if (channel != null) {
            showOverlay = true
        }
    }

    // Close drawer if exiting fullscreen
    LaunchedEffect(isFullscreen) {
        if (!isFullscreen) showChannelDrawer = false
    }

    // Respond to hardware Fire TV remote Play/Pause button
    LaunchedEffect(playPauseToggleSignal) {
        if (playPauseToggleSignal > 0) {
            if (exoPlayer.isPlaying) exoPlayer.pause() else exoPlayer.play()
            showOverlay = true
        }
    }

    // Load stream whenever activeUrl or retry changes
    LaunchedEffect(activeUrl, retryCounter) {
        if (activeUrl.isNullOrBlank()) {
            exoPlayer.stop()
            return@LaunchedEffect
        }
        errorMsg = null
        isBuffering = true

        val headersMap = mutableMapOf<String, String>()
        channel?.headers?.referer?.takeIf { it.isNotBlank() }?.let { headersMap["Referer"] = it }

        val dataSourceFactory = DefaultHttpDataSource.Factory()
            .setAllowCrossProtocolRedirects(true)
            .setConnectTimeoutMs(15_000)
            .setReadTimeoutMs(15_000)
            .setUserAgent(
                channel?.headers?.userAgent?.takeIf { it.isNotBlank() }
                    ?: "Mozilla/5.0 (Linux; Android 11; FireTV) AppleWebKit/537.36 TVPato/2.1",
            )
            .setDefaultRequestProperties(headersMap)

        val rawUrl = candidateUrls.getOrNull(mirrorIdx).orEmpty()
        val isLikelyHls = !channel?.isRadio.let { it == true } && (
            rawUrl.contains(".m3u8", ignoreCase = true) ||
                rawUrl.contains("m3u8", ignoreCase = true) ||
                rawUrl.contains("/hls/", ignoreCase = true) ||
                useProxy
            )

        val mediaItem = MediaItem.Builder()
            .setUri(activeUrl)
            .apply {
                if (isLikelyHls) setMimeType(MimeTypes.APPLICATION_M3U8)
            }
            .build()

        val mediaSource = if (isLikelyHls) {
            HlsMediaSource.Factory(dataSourceFactory)
                .setAllowChunklessPreparation(true)
                .createMediaSource(mediaItem)
        } else {
            DefaultMediaSourceFactory(dataSourceFactory)
                .createMediaSource(mediaItem)
        }

        exoPlayer.setMediaSource(mediaSource)
        exoPlayer.prepare()
        exoPlayer.playWhenReady = true
    }

    // Listen to ExoPlayer state & handle automatic failover
    DisposableEffect(exoPlayer, candidateUrls, mirrorIdx, useProxy) {
        val listener = object : Player.Listener {
            override fun onPlaybackStateChanged(playbackState: Int) {
                isBuffering = playbackState == Player.STATE_BUFFERING
                if (playbackState == Player.STATE_READY) {
                    errorMsg = null
                }
            }

            override fun onIsPlayingChanged(playing: Boolean) {
                isPlaying = playing
            }

            override fun onPlayerError(error: PlaybackException) {
                if (!useProxy) {
                    useProxy = true
                } else if (mirrorIdx + 1 < candidateUrls.size) {
                    useProxy = false
                    mirrorIdx += 1
                } else {
                    isBuffering = false
                    errorMsg = "No se pudo reproducir la señal (${error.errorCodeName})"
                }
            }
        }
        exoPlayer.addListener(listener)
        onDispose { exoPlayer.removeListener(listener) }
    }

    DisposableEffect(Unit) {
        onDispose { exoPlayer.release() }
    }

    // Auto-hide OSD after 4.5 seconds while playing (unless channel drawer is open)
    LaunchedEffect(showOverlay, isPlaying, showChannelDrawer, channel?.id) {
        if (showOverlay && isPlaying && !showChannelDrawer && errorMsg == null) {
            delay(4500)
            showOverlay = false
        }
    }

    val progPercent = remember(epg?.current) {
        val cur = epg?.current
        if (cur != null && cur.stop > cur.start) {
            ((System.currentTimeMillis() - cur.start).toFloat() / (cur.stop - cur.start).toFloat())
                .coerceIn(0f, 1f)
        } else {
            0f
        }
    }

    val containerModifier = if (isFullscreen) {
        Modifier.fillMaxSize().background(Color.Black)
    } else {
        modifier
            .fillMaxWidth()
            .aspectRatio(16f / 9f)
            .clip(RoundedCornerShape(18.dp))
            .background(Color.Black)
            .border(1.dp, TvPatoColors.Border, RoundedCornerShape(18.dp))
    }

    Box(
        modifier = containerModifier.clickable {
            if (showChannelDrawer) {
                showChannelDrawer = false
            } else {
                showOverlay = !showOverlay
            }
        },
    ) {
        if (channel != null) {
            AndroidView(
                factory = { ctx ->
                    PlayerView(ctx).apply {
                        useController = false
                        resizeMode = AspectRatioFrameLayout.RESIZE_MODE_FIT
                        player = exoPlayer
                        layoutParams = FrameLayout.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT,
                            ViewGroup.LayoutParams.MATCH_PARENT,
                        )
                    }
                },
                update = { view ->
                    if (view.player != exoPlayer) view.player = exoPlayer
                },
                modifier = Modifier.fillMaxSize(),
            )

            // Radio FM backdrop
            if (channel.isRadio) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(TvPatoColors.BgPrimary),
                    contentAlignment = Alignment.Center,
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Icon(
                            imageVector = Icons.Default.Radio,
                            contentDescription = null,
                            tint = TvPatoColors.Cyan,
                            modifier = Modifier.size(52.dp),
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(channel.name, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                        Text("Radio FM en Vivo", color = TvPatoColors.Cyan, fontSize = 12.sp)
                    }
                }
            }

            // Loading / Buffering spinner
            if (isBuffering && errorMsg == null) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(Color.Black.copy(alpha = 0.45f)),
                    contentAlignment = Alignment.Center,
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        CircularProgressIndicator(color = TvPatoColors.Cyan, strokeWidth = 3.dp)
                        Spacer(modifier = Modifier.height(10.dp))
                        Text(
                            text = if (useProxy) "Reconectando vía Proxy..." else "Sintonizando señal nativa...",
                            color = TvPatoColors.Cyan,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                }
            }

            // Error overlay
            if (errorMsg != null) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(TvPatoColors.BgPrimary.copy(alpha = 0.92f))
                        .padding(16.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Icon(Icons.Default.Warning, contentDescription = null, tint = TvPatoColors.Gold, modifier = Modifier.size(36.dp))
                        Spacer(modifier = Modifier.height(8.dp))
                        Text("Señal no disponible", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                        Text(errorMsg ?: "", color = TvPatoColors.TextSecondary, fontSize = 11.sp)
                        Spacer(modifier = Modifier.height(12.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            Button(
                                onClick = onNextChannel,
                                colors = ButtonDefaults.buttonColors(containerColor = TvPatoColors.Cyan, contentColor = TvPatoColors.BgPrimary),
                            ) {
                                Text("Siguiente canal", fontWeight = FontWeight.Bold, fontSize = 12.sp)
                            }
                            OutlinedButton(
                                onClick = {
                                    errorMsg = null
                                    mirrorIdx = 0
                                    useProxy = false
                                    retryCounter++
                                },
                            ) {
                                Text("Reintentar", color = Color.White, fontSize = 12.sp)
                            }
                        }
                    }
                }
            }

            // Controls & Zapping OSD Overlay (hidden during Error Overlay so buttons never overlap)
            AnimatedVisibility(
                visible = (showOverlay || !isPlaying) && !showChannelDrawer && errorMsg == null,
                enter = fadeIn(),
                exit = fadeOut(),
                modifier = Modifier.fillMaxSize(),
            ) {
                Box(modifier = Modifier.fillMaxSize()) {
                    // Top bar
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .align(Alignment.TopCenter)
                            .background(Brush.verticalGradient(listOf(Color.Black.copy(alpha = 0.85f), Color.Transparent)))
                            .padding(horizontal = 14.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.weight(1f),
                        ) {
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(50))
                                    .background(TvPatoColors.RedLive.copy(alpha = 0.25f))
                                    .border(1.dp, TvPatoColors.RedLive.copy(alpha = 0.5f), RoundedCornerShape(50))
                                    .padding(horizontal = 8.dp, vertical = 2.dp),
                            ) {
                                Text("EN VIVO", color = Color(0xFFFCA5A5), fontSize = 10.sp, fontWeight = FontWeight.Bold)
                            }
                            if (channelNumber > 0) {
                                Text(
                                    text = "#$channelNumber",
                                    color = TvPatoColors.Cyan,
                                    fontWeight = FontWeight.Black,
                                    fontSize = 14.sp,
                                )
                            }
                            Text(
                                text = channel.name,
                                color = Color.White,
                                fontWeight = FontWeight.Bold,
                                fontSize = 15.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }

                        Row(verticalAlignment = Alignment.CenterVertically) {
                            if (isFullscreen && channels.isNotEmpty() && onSelectChannel != null) {
                                IconButton(onClick = { showChannelDrawer = true }) {
                                    Icon(
                                        imageVector = Icons.AutoMirrored.Filled.FormatListBulleted,
                                        contentDescription = "Lista rápida de canales",
                                        tint = TvPatoColors.Cyan,
                                    )
                                }
                            }
                            IconButton(onClick = { onToggleFavorite(channel) }) {
                                Icon(
                                    imageVector = if (isFavorite) Icons.Default.Favorite else Icons.Default.FavoriteBorder,
                                    contentDescription = "Favorito",
                                    tint = if (isFavorite) TvPatoColors.Cyan else Color.White,
                                )
                            }
                        }
                    }

                    // Bottom Cable-Box OSD + Playback Controls
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .align(Alignment.BottomCenter)
                            .background(Brush.verticalGradient(listOf(Color.Transparent, Color.Black.copy(alpha = 0.92f))))
                            .padding(horizontal = 14.dp, vertical = 12.dp),
                    ) {
                        // Premium Fullscreen Zapping OSD Card (Flow / Cable-Box style)
                        if (isFullscreen) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(bottom = 10.dp)
                                    .clip(RoundedCornerShape(14.dp))
                                    .background(Color(0xCC0A1122))
                                    .border(1.dp, TvPatoColors.Cyan.copy(alpha = 0.35f), RoundedCornerShape(14.dp))
                                    .padding(horizontal = 12.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                            ) {
                                ChannelLogoBox(
                                    name = channel.name,
                                    logoUrl = channel.logo,
                                    fontSize = 14.sp,
                                    modifier = Modifier.size(width = 56.dp, height = 38.dp),
                                )
                                Column(modifier = Modifier.weight(1f)) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                                    ) {
                                        Text(
                                            text = if (channelNumber > 0) "$channelNumber. ${channel.name}" else channel.name,
                                            color = Color.White,
                                            fontSize = 16.sp,
                                            fontWeight = FontWeight.ExtraBold,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                        )
                                    }
                                    Text(
                                        text = epg?.current?.title?.let { "AHORA: $it" } ?: channel.group,
                                        color = TvPatoColors.Cyan,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.SemiBold,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                    if (progPercent > 0f) {
                                        Spacer(modifier = Modifier.height(4.dp))
                                        LinearProgressIndicator(
                                            progress = { progPercent },
                                            color = TvPatoColors.Cyan,
                                            trackColor = TvPatoColors.Border,
                                            modifier = Modifier
                                                .fillMaxWidth(0.75f)
                                                .height(4.dp)
                                                .clip(RoundedCornerShape(50)),
                                        )
                                    }
                                    epg?.next?.title?.let { nextProg ->
                                        Text(
                                            text = "A continuación: $nextProg",
                                            color = TvPatoColors.TextSecondary,
                                            fontSize = 11.sp,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                        )
                                    }
                                }
                            }
                        } else {
                            epg?.current?.let { prog ->
                                Text(
                                    text = "AHORA: ${prog.title}",
                                    color = TvPatoColors.Cyan,
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.SemiBold,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                    modifier = Modifier.padding(bottom = 6.dp),
                                )
                            }
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                IconButton(
                                    onClick = {
                                        if (exoPlayer.isPlaying) exoPlayer.pause() else exoPlayer.play()
                                    },
                                    modifier = Modifier
                                        .size(38.dp)
                                        .clip(CircleShape)
                                        .background(TvPatoColors.Cyan),
                                ) {
                                    Icon(
                                        imageVector = if (isPlaying) Icons.Default.Pause else Icons.Default.PlayArrow,
                                        contentDescription = "Play/Pausa",
                                        tint = TvPatoColors.BgPrimary,
                                    )
                                }

                                IconButton(onClick = onPrevChannel) {
                                    Icon(Icons.Default.SkipPrevious, contentDescription = "Canal anterior", tint = Color.White)
                                }

                                IconButton(onClick = onNextChannel) {
                                    Icon(Icons.Default.SkipNext, contentDescription = "Siguiente canal", tint = Color.White)
                                }

                                IconButton(
                                    onClick = {
                                        isMuted = !isMuted
                                        exoPlayer.volume = if (isMuted) 0f else 1f
                                    },
                                ) {
                                    Icon(
                                        imageVector = if (isMuted) Icons.AutoMirrored.Filled.VolumeOff else Icons.AutoMirrored.Filled.VolumeUp,
                                        contentDescription = "Silenciar",
                                        tint = Color.White,
                                    )
                                }
                            }

                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                if (isFullscreen && channels.isNotEmpty() && onSelectChannel != null) {
                                    OutlinedButton(
                                        onClick = { showChannelDrawer = true },
                                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                                    ) {
                                        Icon(
                                            Icons.AutoMirrored.Filled.FormatListBulleted,
                                            contentDescription = null,
                                            tint = TvPatoColors.Cyan,
                                            modifier = Modifier.size(16.dp),
                                        )
                                        Spacer(modifier = Modifier.width(4.dp))
                                        Text("Canales", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                    }
                                }
                                IconButton(onClick = onToggleFullscreen) {
                                    Icon(
                                        imageVector = if (isFullscreen) Icons.Default.FullscreenExit else Icons.Default.Fullscreen,
                                        contentDescription = "Pantalla completa",
                                        tint = Color.White,
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Transparent Side Mini-Guide Drawer in Fullscreen (change channel without stopping video!)
            AnimatedVisibility(
                visible = isFullscreen && showChannelDrawer && channels.isNotEmpty() && onSelectChannel != null,
                enter = slideInHorizontally(initialOffsetX = { -it }) + fadeIn(),
                exit = slideOutHorizontally(targetOffsetX = { -it }) + fadeOut(),
                modifier = Modifier
                    .align(Alignment.CenterStart)
                    .fillMaxHeight()
                    .width(310.dp),
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(Color(0xDC060B18))
                        .border(1.dp, TvPatoColors.Cyan.copy(alpha = 0.3f))
                        .padding(12.dp),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(bottom = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Text(
                            text = "ZAPPING RÁPIDO (${channels.size})",
                            color = TvPatoColors.Cyan,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.ExtraBold,
                        )
                        IconButton(onClick = { showChannelDrawer = false }, modifier = Modifier.size(28.dp)) {
                            Icon(Icons.Default.Close, contentDescription = "Cerrar guía", tint = Color.White)
                        }
                    }

                    LazyColumn(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(5.dp),
                    ) {
                        itemsIndexed(channels, key = { _, ch -> ch.id }) { idx, ch ->
                            val active = ch.id == channel.id
                            var focused by remember { mutableStateOf(false) }
                            val chEpg = ch.tvgId?.lowercase()?.let { epgMap[it] }

                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(
                                        when {
                                            focused -> Color(0xFFC81E2B)
                                            active -> TvPatoColors.Cyan.copy(alpha = 0.22f)
                                            else -> Color(0x770D1426)
                                        },
                                    )
                                    .border(
                                        width = if (focused || active) 1.5.dp else 0.5.dp,
                                        color = if (focused) Color(0xFFFF6B6B) else if (active) TvPatoColors.Cyan else TvPatoColors.Border,
                                        shape = RoundedCornerShape(10.dp),
                                    )
                                    .onFocusChanged { focused = it.isFocused }
                                    .focusable()
                                    .clickable {
                                        onSelectChannel?.invoke(ch)
                                        showChannelDrawer = false
                                    }
                                    .padding(horizontal = 8.dp, vertical = 7.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                ChannelLogoBox(
                                    name = ch.name,
                                    logoUrl = ch.logo,
                                    fontSize = 10.sp,
                                    modifier = Modifier.size(width = 38.dp, height = 26.dp),
                                )
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = "${idx + 1}. ${ch.name}",
                                        color = Color.White,
                                        fontSize = 13.sp,
                                        fontWeight = if (focused || active) FontWeight.ExtraBold else FontWeight.SemiBold,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                    chEpg?.current?.title?.let { title ->
                                        Text(
                                            text = title,
                                            color = if (focused) Color(0xFFFDE68A) else TvPatoColors.Cyan,
                                            fontSize = 10.sp,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        } else {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Text("Elegí un canal para empezar a mirar", color = TvPatoColors.TextSecondary, fontSize = 13.sp)
            }
        }
    }
}
