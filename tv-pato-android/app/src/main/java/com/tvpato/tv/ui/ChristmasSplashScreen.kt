package com.tvpato.tv.ui

import android.media.MediaPlayer
import androidx.compose.animation.core.*
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tvpato.tv.R
import kotlinx.coroutines.delay
import kotlin.math.sin

private data class SnowParticle(
    val xFraction: Float,
    val speed: Float,
    val radius: Float,
    val phase: Float,
    val alpha: Float,
)

@Composable
fun ChristmasSplashScreen(
    installedVersion: String,
    versionChecked: Boolean,
    hasUpdate: Boolean,
    remoteVersion: String?,
    onFinished: () -> Unit,
) {
    val snowflakes = remember {
        listOf(
            SnowParticle(0.06f, 0.22f, 4f, 0.0f, 0.7f),
            SnowParticle(0.15f, 0.17f, 6f, 1.3f, 0.5f),
            SnowParticle(0.24f, 0.26f, 3.5f, 2.1f, 0.8f),
            SnowParticle(0.35f, 0.19f, 5f, 0.7f, 0.6f),
            SnowParticle(0.47f, 0.24f, 4.5f, 1.9f, 0.75f),
            SnowParticle(0.58f, 0.16f, 6f, 3.0f, 0.45f),
            SnowParticle(0.68f, 0.27f, 3.5f, 0.4f, 0.8f),
            SnowParticle(0.79f, 0.20f, 5f, 2.5f, 0.65f),
            SnowParticle(0.88f, 0.18f, 4.5f, 1.1f, 0.55f),
            SnowParticle(0.95f, 0.23f, 5f, 2.8f, 0.7f),
        )
    }

    var fading by remember { mutableStateOf(false) }

    val progress by animateFloatAsState(
        targetValue = 1f,
        animationSpec = tween(durationMillis = 4100, easing = FastOutSlowInEasing),
        label = "splash_progress",
    )
    val zoom by animateFloatAsState(
        targetValue = 1f,
        animationSpec = tween(durationMillis = 4500, easing = LinearOutSlowInEasing),
        label = "splash_zoom",
    )
    val rootAlpha by animateFloatAsState(
        targetValue = if (fading) 0f else 1f,
        animationSpec = tween(durationMillis = 450),
        label = "splash_alpha",
    )

    val infiniteTransition = rememberInfiniteTransition(label = "snow")
    val snowTick by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 6000, easing = LinearEasing),
            repeatMode = RepeatMode.Restart,
        ),
        label = "snow_tick",
    )

    val context = LocalContext.current

    // Play signature TV Pato cinematic intro sound ("Ta-Dum!" + Christmas sparkle)
    DisposableEffect(Unit) {
        val mp = runCatching {
            MediaPlayer.create(context, R.raw.tv_pato_intro)?.apply {
                setVolume(0.95f, 0.95f)
                start()
            }
        }.getOrNull()
        onDispose {
            runCatching {
                if (mp?.isPlaying == true) mp.stop()
                mp?.release()
            }
        }
    }

    LaunchedEffect(Unit) {
        delay(4200)
        fading = true
        delay(450)
        onFinished()
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(TvPatoColors.BgPrimary)
            .alpha(rootAlpha)
            .clickable {
                fading = true
                onFinished()
            },
    ) {
        Image(
            painter = painterResource(id = R.drawable.christmas_splash),
            contentDescription = "TV Pato Edición Navidad",
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .fillMaxSize()
                .scale(1.06f - (zoom * 0.06f)),
        )

        // Cinematic dark vignette
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        colors = listOf(
                            TvPatoColors.BgPrimary.copy(alpha = 0.55f),
                            Color.Transparent,
                            TvPatoColors.BgPrimary.copy(alpha = 0.85f),
                            TvPatoColors.BgPrimary,
                        ),
                    ),
                ),
        )

        // Smooth native Canvas snow
        Canvas(modifier = Modifier.fillMaxSize()) {
            for (flake in snowflakes) {
                val yNorm = ((snowTick * flake.speed * 4f) + flake.phase) % 1.15f - 0.05f
                val sway = sin((yNorm * 6f) + flake.phase) * 16f
                drawCircle(
                    color = Color.White.copy(alpha = flake.alpha),
                    radius = flake.radius,
                    center = Offset(
                        x = size.width * flake.xFraction + sway,
                        y = size.height * yNorm,
                    ),
                )
            }
        }

        // Bottom overlay
        Column(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .padding(horizontal = 24.dp, vertical = 44.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                modifier = Modifier
                    .clip(RoundedCornerShape(50))
                    .background(
                        Brush.horizontalGradient(
                            listOf(
                                Color(0x55DC2626),
                                Color(0x44F59E0B),
                                Color(0x4400D8FF),
                            ),
                        ),
                    )
                    .border(1.dp, TvPatoColors.Gold.copy(alpha = 0.45f), RoundedCornerShape(50))
                    .padding(horizontal = 14.dp, vertical = 5.dp),
            ) {
                Icon(
                    imageVector = Icons.Default.AutoAwesome,
                    contentDescription = null,
                    tint = TvPatoColors.Gold,
                    modifier = Modifier.size(14.dp),
                )
                Text(
                    text = "EDICIÓN NAVIDAD · NATIVO",
                    color = Color(0xFFFDE68A),
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 1.6.sp,
                )
            }

            Spacer(modifier = Modifier.height(10.dp))

            Text(
                text = buildAnnotatedString {
                    withStyle(SpanStyle(color = Color.White)) { append("TV ") }
                    withStyle(SpanStyle(color = TvPatoColors.Cyan)) { append("PATO") }
                },
                fontSize = 36.sp,
                fontWeight = FontWeight.Black,
                letterSpacing = (-0.5).sp,
            )

            Spacer(modifier = Modifier.height(4.dp))

            Text(
                text = "Sintonizando televisión en vivo con ExoPlayer...",
                color = TvPatoColors.TextSecondary,
                fontSize = 13.sp,
            )

            Spacer(modifier = Modifier.height(18.dp))

            Box(
                modifier = Modifier
                    .width(260.dp)
                    .height(6.dp)
                    .clip(RoundedCornerShape(50))
                    .background(TvPatoColors.BgSurface)
                    .border(1.dp, TvPatoColors.Border, RoundedCornerShape(50)),
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxHeight()
                        .fillMaxWidth(progress.coerceIn(0.08f, 1f))
                        .clip(RoundedCornerShape(50))
                        .background(
                            Brush.horizontalGradient(
                                listOf(TvPatoColors.RedLive, TvPatoColors.Gold, TvPatoColors.Cyan),
                            ),
                        ),
                )
            }
            Spacer(modifier = Modifier.height(14.dp))

            VersionStatusBadge(
                installedVersion = installedVersion,
                versionChecked = versionChecked,
                hasUpdate = hasUpdate,
                remoteVersion = remoteVersion,
            )
        }
    }
}
