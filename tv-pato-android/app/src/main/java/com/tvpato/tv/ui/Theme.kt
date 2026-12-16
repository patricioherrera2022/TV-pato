package com.tvpato.tv.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

object TvPatoColors {
    val BgPrimary = Color(0xFF060911)
    val BgSurface = Color(0xFF0D1321)
    val BgElevated = Color(0xFF131C31)
    val Border = Color(0xFF1E293B)
    val Cyan = Color(0xFF00D8FF)
    val Sky = Color(0xFF0EA5E9)
    val Gold = Color(0xFFFBBF24)
    val RedLive = Color(0xFFEF4444)
    val Emerald = Color(0xFF10B981)
    val TextPrimary = Color(0xFFF8FAFC)
    val TextSecondary = Color(0xFF94A3B8)
}

private val DarkScheme = darkColorScheme(
    primary = TvPatoColors.Cyan,
    onPrimary = TvPatoColors.BgPrimary,
    secondary = TvPatoColors.Sky,
    background = TvPatoColors.BgPrimary,
    surface = TvPatoColors.BgSurface,
    onBackground = TvPatoColors.TextPrimary,
    onSurface = TvPatoColors.TextPrimary,
)

@Composable
fun TvPatoTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = DarkScheme,
        content = content,
    )
}
