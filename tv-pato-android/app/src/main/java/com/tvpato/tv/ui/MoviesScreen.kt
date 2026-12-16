package com.tvpato.tv.ui

import android.content.Intent
import android.net.Uri
import android.os.SystemClock
import android.view.KeyEvent as AndroidKeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.rememberCoroutineScope
import kotlinx.coroutines.delay
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import kotlin.math.roundToInt
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import coil.compose.AsyncImage
import com.tvpato.tv.MainUiState
import com.tvpato.tv.MainViewModel
import com.tvpato.tv.data.AdBlocker
import com.tvpato.tv.data.MOVIE_GENRES
import com.tvpato.tv.data.MovieItem

@Composable
fun MoviesCatalogView(
    state: MainUiState,
    viewModel: MainViewModel,
    isTv: Boolean,
    modifier: Modifier = Modifier,
) {
    val imageLoader = rememberTvPatoImageLoader()
    var searchText by remember(state.movieSearchQuery) { mutableStateOf(state.movieSearchQuery) }

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(horizontal = if (isTv) 4.dp else 10.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        // Header + Search Row
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Icon(Icons.Default.Movie, contentDescription = null, tint = TvPatoColors.Cyan, modifier = Modifier.size(22.dp))
                Text(
                    text = "Películas",
                    color = Color.White,
                    fontSize = if (isTv) 20.sp else 18.sp,
                    fontWeight = FontWeight.Black,
                )
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(50))
                        .background(TvPatoColors.Cyan.copy(alpha = 0.16f))
                        .padding(horizontal = 8.dp, vertical = 2.dp),
                ) {
                    Text("TMDB AR", color = TvPatoColors.Cyan, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                }
            }

            if (!isTv) {
                OutlinedTextField(
                    value = searchText,
                    onValueChange = { searchText = it },
                    placeholder = { Text("Buscar película...", fontSize = 12.sp) },
                    singleLine = true,
                    trailingIcon = {
                        IconButton(onClick = { viewModel.setMovieSearchQuery(searchText) }) {
                            Icon(Icons.Default.Search, contentDescription = "Buscar", tint = TvPatoColors.Cyan)
                        }
                    },
                    modifier = Modifier.width(190.dp),
                )
            }
        }

        // Genre Filter Chips
        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(MOVIE_GENRES) { genre ->
                val selected = state.selectedMovieGenreId == genre.id && state.movieSearchQuery.isBlank()
                Box(
                    modifier = Modifier
                        .tvFocusRing(RoundedCornerShape(50))
                        .clip(RoundedCornerShape(50))
                        .background(if (selected) TvPatoColors.Cyan else TvPatoColors.BgSurface)
                        .border(1.dp, if (selected) TvPatoColors.Cyan else TvPatoColors.Border, RoundedCornerShape(50))
                        .clickable { viewModel.selectMovieGenre(genre.id) }
                        .padding(horizontal = 13.dp, vertical = 7.dp),
                ) {
                    Text(
                        text = genre.name,
                        color = if (selected) TvPatoColors.BgPrimary else Color.White,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
        }

        // Content Grid
        when {
            state.moviesLoading -> {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        CircularProgressIndicator(color = TvPatoColors.Cyan)
                        Spacer(modifier = Modifier.height(10.dp))
                        Text("Cargando cartelera de películas...", color = TvPatoColors.TextSecondary, fontSize = 13.sp)
                    }
                }
            }
            !state.moviesError.isNullOrBlank() -> {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        modifier = Modifier
                            .clip(RoundedCornerShape(16.dp))
                            .background(TvPatoColors.BgSurface)
                            .border(1.dp, TvPatoColors.Border, RoundedCornerShape(16.dp))
                            .padding(20.dp),
                    ) {
                        Icon(Icons.Default.MovieFilter, contentDescription = null, tint = TvPatoColors.Gold, modifier = Modifier.size(36.dp))
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(state.moviesError, color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            "Verificá que TMDB_API_KEY esté configurada en Vercel.",
                            color = TvPatoColors.TextSecondary,
                            fontSize = 12.sp,
                        )
                        Spacer(modifier = Modifier.height(12.dp))
                        Button(
                            onClick = { viewModel.loadMovies() },
                            colors = ButtonDefaults.buttonColors(containerColor = TvPatoColors.Cyan, contentColor = TvPatoColors.BgPrimary),
                        ) {
                            Text("Reintentar", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
            else -> {
                LazyVerticalGrid(
                    columns = GridCells.Adaptive(minSize = if (isTv) 148.dp else 118.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    contentPadding = PaddingValues(bottom = 24.dp),
                    modifier = Modifier.weight(1f),
                ) {
                    items(state.movies, key = { it.id }) { movie ->
                        MoviePosterCard(
                            movie = movie,
                            imageLoader = imageLoader,
                            onClick = { viewModel.openMovieDetail(movie) },
                        )
                    }

                    // Mandatory TMDB Attribution Footer
                    item(span = { GridItemSpan(maxLineSpan) }) {
                        Text(
                            text = "TMDB · This product uses the TMDB API but is not endorsed or certified by TMDB.",
                            color = TvPatoColors.TextSecondary.copy(alpha = 0.7f),
                            fontSize = 10.sp,
                            modifier = Modifier.padding(top = 8.dp),
                        )
                    }
                }
            }
        }
    }

    // Native Movie Detail Modal
    val selected = state.selectedMovie
    if (selected != null) {
        MovieDetailDialog(
            movie = selected,
            loading = state.movieDetailLoading,
            onDismiss = viewModel::closeMovieDetail,
        )
    }
}

@Composable
private fun MoviePosterCard(
    movie: MovieItem,
    imageLoader: coil.ImageLoader,
    onClick: () -> Unit,
) {
    Column(
        modifier = Modifier
            .tvFocusRing(RoundedCornerShape(14.dp))
            .clip(RoundedCornerShape(14.dp))
            .background(TvPatoColors.BgSurface)
            .border(1.dp, TvPatoColors.Border, RoundedCornerShape(14.dp))
            .clickable(onClick = onClick),
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .aspectRatio(2f / 3f)
                .background(Color(0xFF0A101E)),
        ) {
            if (!movie.posterUrl.isNullOrBlank()) {
                AsyncImage(
                    model = movie.posterUrl,
                    imageLoader = imageLoader,
                    contentDescription = movie.title,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize(),
                )
            } else {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Icon(Icons.Default.Movie, contentDescription = null, tint = TvPatoColors.Cyan, modifier = Modifier.size(36.dp))
                }
            }

            // Rating pill
            movie.rating?.let { r ->
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(3.dp),
                    modifier = Modifier
                        .align(Alignment.TopEnd)
                        .padding(6.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .background(Color(0xCC060911))
                        .padding(horizontal = 6.dp, vertical = 2.dp),
                ) {
                    Icon(Icons.Default.Star, contentDescription = null, tint = TvPatoColors.Gold, modifier = Modifier.size(12.dp))
                    Text(
                        text = String.format("%.1f", r),
                        color = Color.White,
                        fontSize = 10.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                }
            }
        }

        Column(modifier = Modifier.padding(horizontal = 8.dp, vertical = 7.dp)) {
            Text(
                text = movie.title,
                color = Color.White,
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            if (movie.year.isNotBlank()) {
                Text(
                    text = movie.year,
                    color = TvPatoColors.TextSecondary,
                    fontSize = 10.sp,
                )
            }
        }
    }
}

@Composable
private fun MovieDetailDialog(
    movie: MovieItem,
    loading: Boolean,
    onDismiss: () -> Unit,
) {
    val context = LocalContext.current
    val imageLoader = rememberTvPatoImageLoader()
    var showPlayLatinPlayer by remember(movie.id) { mutableStateOf(false) }
    var showTrailerPlayer by remember(movie.id) { mutableStateOf(false) }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false),
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth(0.92f)
                .widthIn(max = 760.dp)
                .fillMaxHeight(0.86f)
                .clip(RoundedCornerShape(22.dp))
                .background(TvPatoColors.BgSurface)
                .border(1.dp, TvPatoColors.Cyan.copy(alpha = 0.4f), RoundedCornerShape(22.dp))
                .verticalScroll(rememberScrollState()),
        ) {
            // Backdrop header
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(200.dp)
                    .background(Color(0xFF060911)),
            ) {
                val imgUrl = movie.backdropUrl ?: movie.posterUrl
                if (!imgUrl.isNullOrBlank()) {
                    AsyncImage(
                        model = imgUrl,
                        imageLoader = imageLoader,
                        contentDescription = movie.title,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxSize(),
                    )
                }
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(
                            Brush.verticalGradient(
                                listOf(Color(0x44060911), TvPatoColors.BgSurface),
                            ),
                        ),
                )

                IconButton(
                    onClick = onDismiss,
                    modifier = Modifier
                        .align(Alignment.TopEnd)
                        .padding(10.dp)
                        .tvFocusRing(RoundedCornerShape(50))
                        .clip(RoundedCornerShape(50))
                        .background(Color(0xBB060911)),
                ) {
                    Icon(Icons.Default.Close, contentDescription = "Cerrar", tint = Color.White)
                }

                Column(
                    modifier = Modifier
                        .align(Alignment.BottomStart)
                        .padding(horizontal = 18.dp, vertical = 12.dp),
                ) {
                    Text(
                        text = movie.title,
                        color = Color.White,
                        fontSize = 22.sp,
                        fontWeight = FontWeight.Black,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                    )
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        if (movie.year.isNotBlank()) {
                            Text(movie.year, color = TvPatoColors.TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                        movie.runtimeMinutes?.let {
                            Text("${it} min", color = TvPatoColors.TextSecondary, fontSize = 12.sp)
                        }
                        movie.rating?.let { r ->
                            Text("★ ${String.format("%.1f", r)}", color = TvPatoColors.Gold, fontSize = 12.sp, fontWeight = FontWeight.ExtraBold)
                        }
                    }
                }
            }

            Column(
                modifier = Modifier.padding(horizontal = 18.dp, vertical = 14.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                if (movie.genres.isNotEmpty()) {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        items(movie.genres) { g ->
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(8.dp))
                                    .background(TvPatoColors.BgElevated)
                                    .padding(horizontal = 10.dp, vertical = 4.dp),
                            ) {
                                Text(g, color = TvPatoColors.Cyan, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }

                if (movie.overview.isNotBlank()) {
                    Text(
                        text = movie.overview,
                        color = TvPatoColors.TextPrimary,
                        fontSize = 13.sp,
                        lineHeight = 19.sp,
                    )
                }

                if (movie.cast.isNotEmpty()) {
                    Text(
                        text = "Reparto: ${movie.cast.joinToString(", ")}",
                        color = TvPatoColors.TextSecondary,
                        fontSize = 12.sp,
                    )
                }

                if (loading) {
                    LinearProgressIndicator(color = TvPatoColors.Cyan, modifier = Modifier.fillMaxWidth())
                }

                // Actions: Play (PlayLatin) + Trailer + Close
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    if (movie.tmdbId != null) {
                        Button(
                            onClick = { showPlayLatinPlayer = true },
                            colors = ButtonDefaults.buttonColors(
                                containerColor = TvPatoColors.Cyan,
                                contentColor = TvPatoColors.BgPrimary,
                            ),
                            modifier = Modifier.tvFocusRing(RoundedCornerShape(12.dp)),
                        ) {
                            Icon(Icons.Default.PlayArrow, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Reproducir", fontWeight = FontWeight.ExtraBold)
                        }
                    }

                    movie.trailerKey?.let {
                        Button(
                            onClick = { showTrailerPlayer = true },
                            colors = ButtonDefaults.buttonColors(containerColor = TvPatoColors.RedLive, contentColor = Color.White),
                            modifier = Modifier.tvFocusRing(RoundedCornerShape(12.dp)),
                        ) {
                            Icon(Icons.Default.PlayArrow, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Ver Tráiler", fontWeight = FontWeight.ExtraBold)
                        }
                    }

                    OutlinedButton(
                        onClick = onDismiss,
                        modifier = Modifier.tvFocusRing(RoundedCornerShape(12.dp)),
                    ) {
                        Text("Volver", color = Color.White)
                    }
                }

                // Watch Providers AR
                if (movie.watchProviders.isNotEmpty()) {
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(
                            text = "Dónde ver en Argentina",
                            color = Color.White,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(movie.watchProviders) { prov ->
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                    modifier = Modifier
                                        .tvFocusRing(RoundedCornerShape(10.dp))
                                        .clip(RoundedCornerShape(10.dp))
                                        .background(TvPatoColors.BgElevated)
                                        .border(1.dp, TvPatoColors.Border, RoundedCornerShape(10.dp))
                                        .clickable {
                                            prov.link?.let { url ->
                                                runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }
                                            }
                                        }
                                        .padding(horizontal = 10.dp, vertical = 6.dp),
                                ) {
                                    if (!prov.logoUrl.isNullOrBlank()) {
                                        AsyncImage(
                                            model = prov.logoUrl,
                                            imageLoader = imageLoader,
                                            contentDescription = prov.name,
                                            modifier = Modifier.size(22.dp).clip(RoundedCornerShape(5.dp)),
                                        )
                                    }
                                    Text(prov.name, color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showPlayLatinPlayer && movie.tmdbId != null) {
        PlayLatinPlayerDialog(
            movie = movie,
            onDismiss = { showPlayLatinPlayer = false },
        )
    }

    if (showTrailerPlayer && !movie.trailerKey.isNullOrBlank()) {
        TrailerPlayerDialog(
            title = movie.title,
            trailerKey = movie.trailerKey,
            onDismiss = { showTrailerPlayer = false },
        )
    }
}

/**
 * Reproductor estándar de PlayLatin mediante WebView:
 * https://playlatinsrc.co/movie/{id}
 *
 * Características:
 * - WebViewClient con onPageFinished y onReceivedError para feedback visual
 * - Indicador de carga con timeout (15s) y botón de reintentar
 * - Configuración optimizada para autoplay de video
 * - Manejo correcto de fullscreen via WebChromeClient
 * - loadKey para reconstruir WebView en caso de error
 */
@Composable
private fun PlayLatinPlayerDialog(
    movie: MovieItem,
    onDismiss: () -> Unit,
) {
    val url = "https://playlatinsrc.co/movie/${movie.tmdbId}?language=es-LA&quality=best"
    var customView by remember { mutableStateOf<View?>(null) }
    var customViewCallback by remember { mutableStateOf<WebChromeClient.CustomViewCallback?>(null) }
    var loadKey by remember { mutableStateOf(0) }

    // Reset state when movie or loadKey changes
    var webViewLoaded by remember(loadKey, movie.tmdbId) { mutableStateOf(false) }
    var webViewError by remember(loadKey, movie.tmdbId) { mutableStateOf<String?>(null) }
    // webChromeClient variable (used for tracking, not strictly needed but kept for debugging)
    var _webChromeClient by remember(loadKey) { mutableStateOf<android.webkit.WebChromeClient?>(null) }
    var loadStartTime by remember(loadKey) { mutableStateOf(System.currentTimeMillis()) }
    var webViewProgress by remember(loadKey) { mutableStateOf(0) }
    var webViewRef by remember(loadKey) { mutableStateOf<WebView?>(null) }
    var showTvControls by remember { mutableStateOf(false) }
    var controlsBump by remember { mutableIntStateOf(0) }

    // Virtual TV Mouse Cursor for Fire TV Stick / Smart TV D-Pad
    var containerSize by remember { mutableStateOf(IntSize.Zero) }
    var cursorX by remember { mutableFloatStateOf(0.5f) } // Normalized 0..1 (starts dead-center on Play!)
    var cursorY by remember { mutableFloatStateOf(0.5f) }
    var showCursor by remember { mutableStateOf(true) }
    var cursorBump by remember { mutableIntStateOf(0) }
    val rootFocus = remember { FocusRequester() }

    LaunchedEffect(Unit) {
        runCatching { rootFocus.requestFocus() }
    }

    fun dispatchNativeTap(xNorm: Float, yNorm: Float) {
        val targetView: View = customView ?: webViewRef ?: return
        val w = targetView.width.takeIf { it > 0 } ?: containerSize.width
        val h = targetView.height.takeIf { it > 0 } ?: containerSize.height
        if (w <= 0 || h <= 0) return
        val px = (xNorm * w).coerceIn(1f, (w - 1).toFloat())
        val py = (yNorm * h).coerceIn(1f, (h - 1).toFloat())
        val now = SystemClock.uptimeMillis()
        val down = MotionEvent.obtain(now, now, MotionEvent.ACTION_DOWN, px, py, 0)
        val up = MotionEvent.obtain(now, now + 45, MotionEvent.ACTION_UP, px, py, 0)
        targetView.dispatchTouchEvent(down)
        targetView.dispatchTouchEvent(up)
        down.recycle()
        up.recycle()
    }

    fun evalVideoJs(js: String) {
        webViewRef?.evaluateJavascript(js, null)
    }

    fun toggleVideoPlayback() {
        evalVideoJs("(function(){var v=document.querySelector('video');if(v){if(v.paused){v.play();}else{v.pause();}}})();")
    }

    fun seekVideoBy(deltaSec: Int) {
        evalVideoJs("(function(){var v=document.querySelector('video');if(v){v.currentTime=Math.max(0,(v.currentTime||0)+($deltaSec));}})();")
    }

    // Auto-hide virtual cursor after 4s of inactivity so it never distracts during playback
    LaunchedEffect(showCursor, cursorBump, webViewLoaded) {
        if (showCursor && webViewLoaded && webViewError == null) {
            delay(4000)
            showCursor = false
        }
    }

    // Auto-hide Smart TV remote overlay bar after 5s of inactivity
    LaunchedEffect(showTvControls, controlsBump, webViewLoaded) {
        if (showTvControls && webViewLoaded && webViewError == null) {
            delay(5000)
            showTvControls = false
        }
    }

    // Reset on loadKey change
    LaunchedEffect(loadKey) {
        webViewLoaded = false
        webViewError = null
        loadStartTime = System.currentTimeMillis()
        webViewProgress = 0
    }

    // Timeout: si no carga en 25 segundos, mostrar error
    LaunchedEffect(loadKey, webViewLoaded) {
        if (!webViewLoaded) {
            delay(25000)
            if (!webViewLoaded) {
                webViewError = "Tiempo de espera agotado (25s)"
            }
        }
    }

    Dialog(
        onDismissRequest = {
            if (customView != null) {
                customViewCallback?.onCustomViewHidden()
                customView = null
                customViewCallback = null
            } else {
                onDismiss()
            }
        },
        properties = DialogProperties(
            usePlatformDefaultWidth = false,
            decorFitsSystemWindows = false,
        ),
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color.Black)
                .onSizeChanged { containerSize = it }
                .focusRequester(rootFocus)
                .tvFocusRing(RoundedCornerShape(0.dp), Color.Transparent)
                .onPreviewKeyEvent { keyEvent ->
                    if (keyEvent.type != KeyEventType.KeyDown) return@onPreviewKeyEvent false
                    val code = keyEvent.nativeKeyEvent.keyCode
                    val step = if (keyEvent.nativeKeyEvent.repeatCount > 3) 0.045f else 0.025f
                    when (code) {
                        AndroidKeyEvent.KEYCODE_DPAD_UP -> {
                            cursorY = (cursorY - step).coerceIn(0.02f, 0.98f)
                            showCursor = true
                            cursorBump++
                            true
                        }
                        AndroidKeyEvent.KEYCODE_DPAD_DOWN -> {
                            cursorY = (cursorY + step).coerceIn(0.02f, 0.98f)
                            showCursor = true
                            cursorBump++
                            true
                        }
                        AndroidKeyEvent.KEYCODE_DPAD_LEFT -> {
                            cursorX = (cursorX - step).coerceIn(0.02f, 0.98f)
                            showCursor = true
                            cursorBump++
                            true
                        }
                        AndroidKeyEvent.KEYCODE_DPAD_RIGHT -> {
                            cursorX = (cursorX + step).coerceIn(0.02f, 0.98f)
                            showCursor = true
                            cursorBump++
                            true
                        }
                        AndroidKeyEvent.KEYCODE_DPAD_CENTER,
                        AndroidKeyEvent.KEYCODE_ENTER -> {
                            if (webViewError != null) {
                                loadKey += 1
                            } else {
                                showCursor = true
                                cursorBump++
                                dispatchNativeTap(cursorX, cursorY)
                            }
                            true
                        }
                        AndroidKeyEvent.KEYCODE_MEDIA_PLAY_PAUSE,
                        AndroidKeyEvent.KEYCODE_MEDIA_PLAY,
                        AndroidKeyEvent.KEYCODE_MEDIA_PAUSE -> {
                            toggleVideoPlayback()
                            dispatchNativeTap(0.5f, 0.5f)
                            true
                        }
                        AndroidKeyEvent.KEYCODE_MEDIA_REWIND -> {
                            seekVideoBy(-10)
                            true
                        }
                        AndroidKeyEvent.KEYCODE_MEDIA_FAST_FORWARD -> {
                            seekVideoBy(10)
                            true
                        }
                        AndroidKeyEvent.KEYCODE_MENU -> {
                            showTvControls = !showTvControls
                            controlsBump++
                            true
                        }
                        AndroidKeyEvent.KEYCODE_BACK -> {
                            if (customView != null) {
                                customViewCallback?.onCustomViewHidden()
                                customView = null
                                customViewCallback = null
                                true
                            } else if (showTvControls) {
                                showTvControls = false
                                true
                            } else {
                                onDismiss()
                                true
                            }
                        }
                        else -> false
                    }
                },
        ) {
            // WebView principal (se reconstruye cuando loadKey cambia)
            key(loadKey) {
            AndroidView(
                modifier = Modifier.fillMaxSize(),
                factory = { ctx ->
                    WebView(ctx).apply {
                        webViewRef = this
                        isFocusable = false
                        isFocusableInTouchMode = false
                        layoutParams = FrameLayout.LayoutParams(
                            FrameLayout.LayoutParams.MATCH_PARENT,
                            FrameLayout.LayoutParams.MATCH_PARENT,
                        )
                        setBackgroundColor(android.graphics.Color.BLACK)
                        settings.apply {
                            javaScriptEnabled = true
                            domStorageEnabled = true
                            javaScriptCanOpenWindowsAutomatically = false
                            setSupportMultipleWindows(false)
                            mediaPlaybackRequiresUserGesture = false
                            mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
                            loadWithOverviewMode = true
                            useWideViewPort = true
                            builtInZoomControls = false
                            displayZoomControls = false
                            cacheMode = WebSettings.LOAD_DEFAULT
                            allowFileAccess = true
                            allowContentAccess = false
                        }
                        val initialHost = runCatching { Uri.parse(url).host }.getOrNull()
                        // WebViewClient con bloqueo de anuncios, popups y redirecciones externas (estilo Brave)
                        webViewClient = object : WebViewClient() {
                            override fun shouldInterceptRequest(
                                view: WebView?,
                                request: android.webkit.WebResourceRequest?,
                            ): android.webkit.WebResourceResponse? {
                                val reqUrl = request?.url?.toString()
                                if (AdBlocker.isAdRequest(reqUrl)) {
                                    return AdBlocker.emptyResponse()
                                }
                                return super.shouldInterceptRequest(view, request)
                            }

                            override fun shouldOverrideUrlLoading(
                                view: WebView?,
                                request: android.webkit.WebResourceRequest?,
                            ): Boolean {
                                val targetUrl = request?.url?.toString()
                                // Bloquear popups, anuncios y redirecciones a dominios externos
                                if (AdBlocker.isAdRequest(targetUrl)) return true
                                if (request?.isForMainFrame == true && !AdBlocker.isAllowedNavigation(targetUrl, initialHost)) {
                                    return true
                                }
                                return false
                            }

                            override fun onPageFinished(view: WebView?, finishedUrl: String?) {
                                super.onPageFinished(view, finishedUrl)
                                view?.evaluateJavascript(AdBlocker.ANTI_POPUP_JS, null)
                                webViewLoaded = true
                                webViewError = null
                            }

                            override fun onReceivedError(
                                view: WebView?,
                                request: android.webkit.WebResourceRequest?,
                                error: android.webkit.WebResourceError?,
                            ) {
                                if (request?.isForMainFrame == true) {
                                    webViewError = error?.description?.toString() ?: "Error al cargar"
                                }
                            }
                        }
                        webChromeClient = object : WebChromeClient() {
                            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                                webViewProgress = newProgress
                            }

                            override fun onShowCustomView(view: View, callback: CustomViewCallback) {
                                customView = view
                                customViewCallback = callback
                            }

                            override fun onHideCustomView() {
                                customView = null
                                customViewCallback = null
                            }
                        }.also { _webChromeClient = it }
                        loadUrl(url)
                    }
                },
            )
            }

            // Indicador de carga (visible hasta que webViewLoaded sea true)
            if (!webViewLoaded && customView == null) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(Color.Black),
                    contentAlignment = Alignment.Center,
                ) {
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(16.dp),
                        modifier = Modifier.padding(horizontal = 32.dp),
                    ) {
                        // Progress bar (indeterminate when loading, determinate when progress > 0)
                        if (webViewProgress > 0 && webViewProgress < 100) {
                            LinearProgressIndicator(
                                progress = { webViewProgress / 100f },
                                color = TvPatoColors.Cyan,
                                trackColor = TvPatoColors.BgElevated,
                                modifier = Modifier.fillMaxWidth(),
                            )
                        } else {
                            CircularProgressIndicator(
                                modifier = Modifier.size(48.dp),
                                color = TvPatoColors.Cyan,
                                strokeWidth = 3.dp,
                            )
                        }
                        Text(
                            text = when {
                                webViewError != null -> webViewError!!
                                webViewProgress > 0 && webViewProgress < 100 -> "Cargando ${webViewProgress}%"
                                webViewProgress >= 100 -> "Listo!"
                                else -> "Conectando con PlayLatin..."
                            },
                            color = Color.White,
                            fontSize = 14.sp,
                        )
                        if (webViewError != null) {
                            Button(
                                onClick = {
                                    // Reconstruir WebView desde cero
                                    loadKey += 1
                                },
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = TvPatoColors.Cyan,
                                    contentColor = TvPatoColors.BgPrimary,
                                ),
                                modifier = Modifier.tvFocusRing(RoundedCornerShape(12.dp)),
                            ) {
                                Text("Reintentar", fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }

            // Native fullscreen video overlay (when the iframe requests fullscreen)
            customView?.let { view ->
                AndroidView(
                    modifier = Modifier.fillMaxSize(),
                    factory = { ctx ->
                        FrameLayout(ctx).apply {
                            setBackgroundColor(android.graphics.Color.BLACK)
                        }
                    },
                    update = { container ->
                        // Re-parent safely: the custom view may still be attached
                        // to the WebView's internal container.
                        (view.parent as? ViewGroup)?.removeView(view)
                        if (container.childCount == 0 || container.getChildAt(0) !== view) {
                            container.removeAllViews()
                            container.addView(
                                view,
                                FrameLayout.LayoutParams(
                                    FrameLayout.LayoutParams.MATCH_PARENT,
                                    FrameLayout.LayoutParams.MATCH_PARENT,
                                ),
                            )
                        }
                    },
                )
            }

            // Virtual Fire TV / Smart TV Pointer Overlay (starts centered over Play button!)
            if (showCursor && containerSize.width > 0 && containerSize.height > 0 && webViewLoaded && webViewError == null) {
                val cursorSizePx = with(LocalDensity.current) { 26.dp.toPx() }
                val offsetX = (cursorX * containerSize.width - cursorSizePx / 2f).roundToInt()
                val offsetY = (cursorY * containerSize.height - cursorSizePx / 2f).roundToInt()

                Box(
                    modifier = Modifier
                        .offset { IntOffset(offsetX, offsetY) }
                        .size(26.dp)
                        .clip(RoundedCornerShape(50))
                        .background(TvPatoColors.Cyan.copy(alpha = 0.32f))
                        .border(2.5.dp, Color.White, RoundedCornerShape(50)),
                    contentAlignment = Alignment.Center,
                ) {
                    Box(
                        modifier = Modifier
                            .size(7.dp)
                            .clip(RoundedCornerShape(50))
                            .background(TvPatoColors.Cyan),
                    )
                }

                // Subtle bottom-center Fire TV remote hint while cursor is visible
                Box(
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .padding(bottom = 14.dp)
                        .clip(RoundedCornerShape(50))
                        .background(Color(0xBB060911))
                        .border(1.dp, TvPatoColors.Cyan.copy(alpha = 0.4f), RoundedCornerShape(50))
                        .padding(horizontal = 14.dp, vertical = 5.dp),
                ) {
                    Text(
                        text = "⬆⬇⬅➡ Mover puntero · OK Tocar · Atrás Salir",
                        color = Color.White,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }

            // Smart TV / Fire TV Remote Control Overlay Bar (toggle with Menu button or touch)
            if (showTvControls || !webViewLoaded) {
                Row(
                    modifier = Modifier
                        .align(Alignment.TopCenter)
                        .fillMaxWidth()
                        .background(
                            Brush.verticalGradient(
                                listOf(Color(0xDD060911), Color.Transparent),
                            ),
                        )
                        .padding(horizontal = 16.dp, vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text(
                        text = movie.title,
                        color = Color.White,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.ExtraBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f),
                    )

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        IconButton(
                            onClick = {
                                seekVideoBy(-10)
                                controlsBump++
                            },
                            modifier = Modifier
                                .tvFocusRing(RoundedCornerShape(50))
                                .clip(RoundedCornerShape(50))
                                .background(Color(0xCC0D1321)),
                        ) {
                            Icon(Icons.Default.Replay10, contentDescription = "Retroceder 10s", tint = Color.White)
                        }

                        IconButton(
                            onClick = {
                                toggleVideoPlayback()
                                controlsBump++
                            },
                            modifier = Modifier
                                .tvFocusRing(RoundedCornerShape(50))
                                .clip(RoundedCornerShape(50))
                                .background(TvPatoColors.Cyan),
                        ) {
                            Icon(Icons.Default.PlayArrow, contentDescription = "Play / Pausa", tint = TvPatoColors.BgPrimary)
                        }

                        IconButton(
                            onClick = {
                                seekVideoBy(10)
                                controlsBump++
                            },
                            modifier = Modifier
                                .tvFocusRing(RoundedCornerShape(50))
                                .clip(RoundedCornerShape(50))
                                .background(Color(0xCC0D1321)),
                        ) {
                            Icon(Icons.Default.Forward10, contentDescription = "Adelantar 10s", tint = Color.White)
                        }

                        IconButton(
                            onClick = {
                                loadKey += 1
                                controlsBump++
                            },
                            modifier = Modifier
                                .tvFocusRing(RoundedCornerShape(50))
                                .clip(RoundedCornerShape(50))
                                .background(Color(0xCC0D1321)),
                        ) {
                            Icon(Icons.Default.Refresh, contentDescription = "Recargar reproductor", tint = TvPatoColors.Cyan)
                        }

                        IconButton(
                            onClick = {
                                customViewCallback?.onCustomViewHidden()
                                onDismiss()
                            },
                            modifier = Modifier
                                .tvFocusRing(RoundedCornerShape(50))
                                .clip(RoundedCornerShape(50))
                                .background(Color(0xCCDC2626)),
                        ) {
                            Icon(Icons.Default.Close, contentDescription = "Cerrar reproductor", tint = Color.White)
                        }
                    }
                }
            }
        }
    }
}

/**
 * Reproductor de Tráiler oficial de YouTube integrado dentro de TV Pato
 * (sin salir a la app externa de YouTube ni al navegador).
 */
@Composable
private fun TrailerPlayerDialog(
    title: String,
    trailerKey: String,
    onDismiss: () -> Unit,
) {
    var webViewRef by remember { mutableStateOf<WebView?>(null) }
    var isLoading by remember { mutableStateOf(true) }
    var isPaused by remember { mutableStateOf(false) }
    val closeFocus = remember { FocusRequester() }

    LaunchedEffect(Unit) {
        runCatching { closeFocus.requestFocus() }
    }

    fun toggleTrailerPlay() {
        val cmd = if (isPaused) "playVideo" else "pauseVideo"
        webViewRef?.evaluateJavascript(
            "(function(){var f=document.getElementById('yt');if(f&&f.contentWindow){f.contentWindow.postMessage(JSON.stringify({event:'command',func:'$cmd',args:[]}),'*');}})();",
            null,
        )
        isPaused = !isPaused
    }

    val safeKey = remember(trailerKey) { trailerKey.replace(Regex("[^a-zA-Z0-9_-]"), "") }
    val embedHtml = remember(safeKey) {
        """
        <!doctype html>
        <html>
          <head>
            <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"/>
            <style>
              html,body{margin:0;padding:0;width:100%;height:100%;background:#000;overflow:hidden;}
              iframe{position:fixed;inset:0;width:100%;height:100%;border:0;}
            </style>
          </head>
          <body>
            <iframe id="yt"
              src="https://www.youtube.com/embed/$safeKey?autoplay=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1&fs=1"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowfullscreen>
            </iframe>
          </body>
        </html>
        """.trimIndent()
    }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(
            usePlatformDefaultWidth = false,
            decorFitsSystemWindows = false,
        ),
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color.Black)
                .onPreviewKeyEvent { ev ->
                    if (ev.type != KeyEventType.KeyDown) return@onPreviewKeyEvent false
                    when (ev.nativeKeyEvent.keyCode) {
                        AndroidKeyEvent.KEYCODE_MEDIA_PLAY_PAUSE,
                        AndroidKeyEvent.KEYCODE_MEDIA_PLAY,
                        AndroidKeyEvent.KEYCODE_MEDIA_PAUSE -> {
                            toggleTrailerPlay()
                            true
                        }
                        AndroidKeyEvent.KEYCODE_BACK -> {
                            onDismiss()
                            true
                        }
                        else -> false
                    }
                },
        ) {
            AndroidView(
                modifier = Modifier.fillMaxSize(),
                factory = { ctx ->
                    WebView(ctx).apply {
                        webViewRef = this
                        setBackgroundColor(android.graphics.Color.BLACK)
                        layoutParams = FrameLayout.LayoutParams(
                            FrameLayout.LayoutParams.MATCH_PARENT,
                            FrameLayout.LayoutParams.MATCH_PARENT,
                        )
                        settings.apply {
                            javaScriptEnabled = true
                            domStorageEnabled = true
                            mediaPlaybackRequiresUserGesture = false
                            javaScriptCanOpenWindowsAutomatically = false
                            setSupportMultipleWindows(false)
                            loadWithOverviewMode = true
                            useWideViewPort = true
                        }
                        webViewClient = object : WebViewClient() {
                            override fun onPageFinished(view: WebView?, url: String?) {
                                super.onPageFinished(view, url)
                                isLoading = false
                            }

                            override fun shouldOverrideUrlLoading(
                                view: WebView?,
                                request: android.webkit.WebResourceRequest?,
                            ): Boolean {
                                // Mantener siempre dentro de TV Pato sin abrir YouTube externo
                                return true
                            }
                        }
                        webChromeClient = WebChromeClient()
                        loadDataWithBaseURL("https://www.youtube.com", embedHtml, "text/html", "UTF-8", null)
                    }
                },
            )

            if (isLoading) {
                Box(
                    modifier = Modifier.fillMaxSize().background(Color.Black.copy(alpha = 0.7f)),
                    contentAlignment = Alignment.Center,
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        CircularProgressIndicator(color = TvPatoColors.Cyan, strokeWidth = 3.dp)
                        Spacer(modifier = Modifier.height(10.dp))
                        Text("Cargando tráiler oficial...", color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                    }
                }
            }

            // Top bar: Title + Play/Pause + Close (D-Pad friendly)
            Row(
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .fillMaxWidth()
                    .background(Brush.verticalGradient(listOf(Color(0xDD060911), Color.Transparent)))
                    .statusBarsPadding()
                    .padding(horizontal = 16.dp, vertical = 12.dp),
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
                            .clip(RoundedCornerShape(6.dp))
                            .background(TvPatoColors.RedLive)
                            .padding(horizontal = 8.dp, vertical = 2.dp),
                    ) {
                        Text("TRÁILER", color = Color.White, fontSize = 10.sp, fontWeight = FontWeight.ExtraBold)
                    }
                    Text(
                        text = title,
                        color = Color.White,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.ExtraBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    IconButton(
                        onClick = { toggleTrailerPlay() },
                        modifier = Modifier
                            .tvFocusRing(RoundedCornerShape(50))
                            .clip(RoundedCornerShape(50))
                            .background(TvPatoColors.Cyan),
                    ) {
                        Icon(
                            imageVector = if (isPaused) Icons.Default.PlayArrow else Icons.Default.Pause,
                            contentDescription = "Play / Pausa",
                            tint = TvPatoColors.BgPrimary,
                        )
                    }

                    IconButton(
                        onClick = onDismiss,
                        modifier = Modifier
                            .focusRequester(closeFocus)
                            .tvFocusRing(RoundedCornerShape(50))
                            .clip(RoundedCornerShape(50))
                            .background(Color(0xCCDC2626)),
                    ) {
                        Icon(Icons.Default.Close, contentDescription = "Cerrar tráiler", tint = Color.White)
                    }
                }
            }
        }
    }
}
