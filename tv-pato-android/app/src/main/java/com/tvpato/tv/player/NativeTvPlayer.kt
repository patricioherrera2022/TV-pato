package com.tvpato.tv.player

import android.view.ViewGroup
import android.widget.FrameLayout
import androidx.annotation.OptIn
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.DefaultHttpDataSource
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
import androidx.media3.ui.AspectRatioFrameLayout
import androidx.media3.ui.PlayerView
import com.tvpato.tv.data.Channel
import com.tvpato.tv.data.ChannelEpg
import com.tvpato.tv.data.TvPatoApi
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
) {
    val context = LocalContext.current

    var isPlaying by remember { mutableStateOf(true) }
    var isBuffering by remember { mutableStateOf(false) }
    var isMuted by remember { mutableStateOf(false) }
    var errorMsg by remember { mutableStateOf<String?>(null) }
    var showOverlay by remember { mutableStateOf(true) }
    var mirrorIdx by remember(channel?.id) { mutableIntStateOf(0) }
    var useProxy by remember(channel?.id) { mutableStateOf(false) }
    var retryCounter by remember(channel?.id) { mutableIntStateOf(0) }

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
                    ?: "Mozilla/5.0 (Linux; Android 11; FireTV) AppleWebKit/537.36 TVPato/2.0",
            )
            .setDefaultRequestProperties(headersMap)

        val mediaSource = DefaultMediaSourceFactory(dataSourceFactory)
            .createMediaSource(MediaItem.fromUri(activeUrl))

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

    // Auto-hide controls after 4 seconds while playing
    LaunchedEffect(showOverlay, isPlaying) {
        if (showOverlay && isPlaying && errorMsg == null) {
            delay(4000)
            showOverlay = false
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
        modifier = containerModifier.clickable { showOverlay = !showOverlay },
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

            // Controls Overlay
            if (showOverlay || !isPlaying) {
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
                        Text(
                            text = channel.name,
                            color = Color.White,
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }

                    IconButton(onClick = { onToggleFavorite(channel) }) {
                        Icon(
                            imageVector = if (isFavorite) Icons.Default.Favorite else Icons.Default.FavoriteBorder,
                            contentDescription = "Favorito",
                            tint = if (isFavorite) TvPatoColors.Cyan else Color.White,
                        )
                    }
                }

                // Bottom bar
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .align(Alignment.BottomCenter)
                        .background(Brush.verticalGradient(listOf(Color.Transparent, Color.Black.copy(alpha = 0.9f))))
                        .padding(horizontal = 12.dp, vertical = 10.dp),
                ) {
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
                                    imageVector = if (isMuted) Icons.Default.VolumeOff else Icons.Default.VolumeUp,
                                    contentDescription = "Silenciar",
                                    tint = Color.White,
                                )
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
        } else {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Text("Elegí un canal para empezar a mirar", color = TvPatoColors.TextSecondary, fontSize = 13.sp)
            }
        }
    }
}
