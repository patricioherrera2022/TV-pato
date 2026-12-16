package com.tvpato.tv.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.ImageLoader
import coil.compose.SubcomposeAsyncImage
import coil.decode.SvgDecoder
import coil.request.ImageRequest
import kotlinx.coroutines.delay
import okhttp3.OkHttpClient
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Visible D-Pad focus ring for Fire TV Stick across ALL layouts (TV, Mobile, Tablet)
 * so the user NEVER loses track of the cursor even if they accidentally pick Mobile/Tablet.
 */
fun Modifier.tvFocusRing(
    shape: Shape = RoundedCornerShape(12.dp),
    focusColor: Color = TvPatoColors.Gold,
): Modifier = composed {
    var focused by remember { mutableStateOf(false) }
    this
        .scale(if (focused) 1.06f else 1f)
        .border(
            width = if (focused) 2.5.dp else 0.dp,
            color = if (focused) focusColor else Color.Transparent,
            shape = shape,
        )
        .onFocusChanged { focused = it.isFocused }
        .focusable()
}

private val FallbackGradients = listOf(
    listOf(Color(0xFF0E7490), Color(0xFF1E3A8A)),
    listOf(Color(0xFF0369A1), Color(0xFF312E81)),
    listOf(Color(0xFF047857), Color(0xFF0F766E)),
    listOf(Color(0xFF6D28D9), Color(0xFF1D4ED8)),
    listOf(Color(0xFFB45309), Color(0xFF9A3412)),
)

private fun channelInitials(name: String): String {
    val words = name.replace(Regex("[^a-zA-Z0-9\\sáéíóúñÁÉÍÓÚÑ]"), " ")
        .trim()
        .split(Regex("\\s+"))
        .filter { it.isNotBlank() }
    if (words.isEmpty()) return "TV"
    if (words.size == 1) return words[0].take(3).uppercase()
    return (words[0].take(1) + words[1].take(2)).uppercase()
}

@Composable
fun rememberTvPatoImageLoader(): ImageLoader {
    val context = LocalContext.current
    return remember(context) {
        val okHttp = OkHttpClient.Builder()
            .addInterceptor { chain ->
                val req = chain.request().newBuilder()
                    .header("User-Agent", "Mozilla/5.0 (Linux; Android 11; TVPato) AppleWebKit/537.36")
                    .build()
                chain.proceed(req)
            }
            .build()
        ImageLoader.Builder(context)
            .okHttpClient(okHttp)
            .components { add(SvgDecoder.Factory()) }
            .crossfade(true)
            .build()
    }
}

@Composable
fun ChannelLogoBox(
    name: String,
    logoUrl: String?,
    modifier: Modifier = Modifier,
    fontSize: TextUnit = 14.sp,
) {
    val context = LocalContext.current
    val imageLoader = rememberTvPatoImageLoader()
    val gradient = remember(name) {
        val hash = name.fold(0) { acc, c -> acc + c.code }
        FallbackGradients[hash % FallbackGradients.size]
    }
    val initials = remember(name) { channelInitials(name) }

    val fallback: @Composable () -> Unit = {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .clip(RoundedCornerShape(10.dp))
                .background(Brush.linearGradient(gradient))
                .border(1.dp, Color.White.copy(alpha = 0.14f), RoundedCornerShape(10.dp)),
            contentAlignment = Alignment.Center,
        ) {
            Text(
                text = initials,
                color = Color.White,
                fontSize = fontSize,
                fontWeight = FontWeight.Black,
                letterSpacing = 0.5.sp,
            )
        }
    }

    Box(modifier = modifier, contentAlignment = Alignment.Center) {
        if (logoUrl.isNullOrBlank()) {
            fallback()
        } else {
            SubcomposeAsyncImage(
                model = ImageRequest.Builder(context)
                    .data(logoUrl)
                    .build(),
                imageLoader = imageLoader,
                contentDescription = name,
                contentScale = ContentScale.Fit,
                loading = { fallback() },
                error = { fallback() },
                modifier = Modifier.fillMaxSize(),
            )
        }
    }
}

@Composable
fun rememberLiveClock(): String {
    var timeText by remember { mutableStateOf(formatCurrentTime()) }
    LaunchedEffect(Unit) {
        while (true) {
            timeText = formatCurrentTime()
            delay(20_000)
        }
    }
    return timeText
}

private fun formatCurrentTime(): String {
    val sdf = SimpleDateFormat("HH:mm", Locale.getDefault())
    return sdf.format(Date())
}

@Composable
fun ParentalPinDialog(
    onDismiss: () -> Unit,
    onVerify: (String) -> Boolean,
) {
    var pin by remember { mutableStateOf("") }
    var error by remember { mutableStateOf(false) }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = TvPatoColors.BgSurface,
        title = {
            Text("Control Parental (+18)", color = Color.White, fontWeight = FontWeight.Bold)
        },
        text = {
            Column {
                Text(
                    "Ingresá el PIN de 4 dígitos para desbloquear canales para adultos.",
                    color = TvPatoColors.TextSecondary,
                    fontSize = 13.sp,
                )
                Spacer(modifier = Modifier.height(12.dp))
                OutlinedTextField(
                    value = pin,
                    onValueChange = {
                        if (it.length <= 4 && it.all(Char::isDigit)) {
                            pin = it
                            error = false
                        }
                    },
                    label = { Text("PIN") },
                    singleLine = true,
                    visualTransformation = PasswordVisualTransformation(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                    isError = error,
                    modifier = Modifier.fillMaxWidth(),
                )
                if (error) {
                    Spacer(modifier = Modifier.height(6.dp))
                    Text("PIN incorrecto", color = TvPatoColors.RedLive, fontSize = 12.sp)
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    if (!onVerify(pin)) {
                        error = true
                        pin = ""
                    }
                },
                colors = ButtonDefaults.buttonColors(
                    containerColor = TvPatoColors.Cyan,
                    contentColor = TvPatoColors.BgPrimary,
                ),
            ) {
                Text("Desbloquear", fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Cancelar", color = TvPatoColors.TextSecondary)
            }
        },
    )
}

@Composable
fun AppUpdateDialog(
    versionName: String,
    changelog: String,
    forceUpdate: Boolean,
    downloading: Boolean,
    progress: Float,
    statusMessage: String?,
    onStartDownload: () -> Unit,
    onDismiss: () -> Unit,
) {
    AlertDialog(
        onDismissRequest = { if (!forceUpdate && !downloading) onDismiss() },
        containerColor = TvPatoColors.BgSurface,
        title = {
            Column {
                Text(
                    text = "Nueva actualización disponible",
                    color = Color.White,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 18.sp,
                )
                Text(
                    text = "TV Pato v$versionName",
                    color = TvPatoColors.Cyan,
                    fontWeight = FontWeight.Bold,
                    fontSize = 13.sp,
                )
            }
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    text = changelog,
                    color = TvPatoColors.TextPrimary,
                    fontSize = 13.sp,
                )

                if (downloading) {
                    LinearProgressIndicator(
                        progress = { progress.coerceIn(0f, 1f) },
                        color = TvPatoColors.Cyan,
                        trackColor = TvPatoColors.BgElevated,
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Text(
                        text = "${(progress * 100).toInt()}% descargado...",
                        color = TvPatoColors.Cyan,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }

                if (!statusMessage.isNullOrBlank()) {
                    Text(
                        text = statusMessage,
                        color = TvPatoColors.Gold,
                        fontSize = 12.sp,
                    )
                }
            }
        },
        confirmButton = {
            Button(
                onClick = onStartDownload,
                enabled = !downloading,
                colors = ButtonDefaults.buttonColors(
                    containerColor = TvPatoColors.Cyan,
                    contentColor = TvPatoColors.BgPrimary,
                ),
            ) {
                Text(
                    text = if (downloading) "Descargando..." else "Descargar e instalar",
                    fontWeight = FontWeight.ExtraBold,
                )
            }
        },
        dismissButton = {
            if (!forceUpdate && !downloading) {
                TextButton(onClick = onDismiss) {
                    Text("Más tarde", color = TvPatoColors.TextSecondary)
                }
            }
        },
    )
}

@Composable
fun VersionStatusBadge(
    installedVersion: String,
    versionChecked: Boolean,
    hasUpdate: Boolean,
    remoteVersion: String?,
    modifier: Modifier = Modifier,
) {
    val (bg, border, textColor, statusText) = when {
        hasUpdate -> listOf(
            TvPatoColors.Gold.copy(alpha = 0.18f),
            TvPatoColors.Gold.copy(alpha = 0.55f),
            TvPatoColors.Gold,
            "v$installedVersion · Nueva v${remoteVersion ?: ""} disponible",
        )
        versionChecked -> listOf(
            TvPatoColors.Emerald.copy(alpha = 0.16f),
            TvPatoColors.Emerald.copy(alpha = 0.5f),
            TvPatoColors.Emerald,
            "v$installedVersion · ✓ Actualizado",
        )
        else -> listOf(
            TvPatoColors.BgSurface.copy(alpha = 0.85f),
            TvPatoColors.Border,
            TvPatoColors.TextSecondary,
            "v$installedVersion · Verificando...",
        )
    }

    Box(
        modifier = modifier
            .clip(RoundedCornerShape(50))
            .background(bg as Color)
            .border(1.dp, border as Color, RoundedCornerShape(50))
            .padding(horizontal = 12.dp, vertical = 4.dp),
    ) {
        Text(
            text = statusText as String,
            color = textColor as Color,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
        )
    }
}
