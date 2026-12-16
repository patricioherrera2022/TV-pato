package com.tvpato.tv.ui

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Backspace
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tvpato.tv.R

@Composable
fun LoginScreen(
    error: String?,
    installedVersion: String,
    versionChecked: Boolean,
    hasUpdate: Boolean,
    remoteVersion: String?,
    onSubmitPin: (String) -> Boolean,
) {
    var pin by remember { mutableStateOf("") }
    var localError by remember { mutableStateOf<String?>(null) }
    val firstKeyFocus = remember { FocusRequester() }

    LaunchedEffect(Unit) {
        runCatching { firstKeyFocus.requestFocus() }
    }

    fun appendDigit(digit: String) {
        if (pin.length >= 4) return
        localError = null
        val updated = pin + digit
        pin = updated
        if (updated.length == 4) {
            if (!onSubmitPin(updated)) {
                localError = "Código incorrecto. Probá nuevamente."
                pin = ""
            }
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    listOf(Color(0xFF050812), Color(0xFF0A1328), Color(0xFF060911)),
                ),
            )
            .statusBarsPadding()
            .navigationBarsPadding()
            .padding(20.dp),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 380.dp)
                .fillMaxWidth()
                .clip(RoundedCornerShape(24.dp))
                .background(TvPatoColors.BgSurface)
                .border(1.dp, TvPatoColors.Border, RoundedCornerShape(24.dp))
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp, vertical = 22.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Image(
                painter = painterResource(id = R.drawable.tv_pato_logo),
                contentDescription = "TV Pato",
                modifier = Modifier
                    .size(68.dp)
                    .clip(RoundedCornerShape(16.dp))
                    .border(1.5.dp, TvPatoColors.Cyan.copy(alpha = 0.55f), RoundedCornerShape(16.dp)),
            )

            Spacer(modifier = Modifier.height(10.dp))

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Icon(Icons.Default.Lock, contentDescription = null, tint = TvPatoColors.Cyan, modifier = Modifier.size(18.dp))
                Text(
                    text = "Acceso TV Pato",
                    color = Color.White,
                    fontSize = 21.sp,
                    fontWeight = FontWeight.Black,
                )
            }

            Spacer(modifier = Modifier.height(4.dp))

            Text(
                text = "Ingresá el código de acceso de 4 dígitos",
                color = TvPatoColors.TextSecondary,
                fontSize = 12.sp,
                textAlign = TextAlign.Center,
            )

            Spacer(modifier = Modifier.height(18.dp))

            // 4 PIN Dots
            Row(
                horizontalArrangement = Arrangement.spacedBy(14.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                repeat(4) { idx ->
                    val filled = idx < pin.length
                    Box(
                        modifier = Modifier
                            .size(46.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(if (filled) TvPatoColors.Cyan.copy(alpha = 0.2f) else Color(0xFF070B14))
                            .border(
                                width = if (filled) 2.dp else 1.dp,
                                color = if (filled) TvPatoColors.Cyan else TvPatoColors.Border,
                                shape = RoundedCornerShape(12.dp),
                            ),
                        contentAlignment = Alignment.Center,
                    ) {
                        if (filled) {
                            Box(
                                modifier = Modifier
                                    .size(14.dp)
                                    .clip(CircleShape)
                                    .background(TvPatoColors.Cyan),
                            )
                        }
                    }
                }
            }

            val shownError = localError ?: error
            if (!shownError.isNullOrBlank()) {
                Spacer(modifier = Modifier.height(10.dp))
                Text(
                    text = shownError,
                    color = TvPatoColors.RedLive,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    textAlign = TextAlign.Center,
                )
            } else {
                Spacer(modifier = Modifier.height(14.dp))
            }

            Spacer(modifier = Modifier.height(8.dp))

            // D-Pad & Touch Numeric Keypad (3x4)
            val rows = listOf(
                listOf("1", "2", "3"),
                listOf("4", "5", "6"),
                listOf("7", "8", "9"),
            )

            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                rows.forEachIndexed { rIdx, rowDigits ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        rowDigits.forEachIndexed { cIdx, digit ->
                            PinKeyButton(
                                label = digit,
                                onClick = { appendDigit(digit) },
                                modifier = Modifier
                                    .weight(1f)
                                    .then(if (rIdx == 1 && cIdx == 1) Modifier.focusRequester(firstKeyFocus) else Modifier),
                            )
                        }
                    }
                }

                // Bottom row: Backspace, 0, OK
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    PinIconKeyButton(
                        icon = Icons.AutoMirrored.Filled.Backspace,
                        contentDescription = "Borrar",
                        tint = TvPatoColors.Gold,
                        onClick = {
                            if (pin.isNotEmpty()) pin = pin.dropLast(1)
                            localError = null
                        },
                        modifier = Modifier.weight(1f),
                    )
                    PinKeyButton(
                        label = "0",
                        onClick = { appendDigit("0") },
                        modifier = Modifier.weight(1f),
                    )
                    PinIconKeyButton(
                        icon = Icons.Default.Check,
                        contentDescription = "Ingresar",
                        tint = TvPatoColors.Cyan,
                        onClick = {
                            if (pin.length == 4 && !onSubmitPin(pin)) {
                                localError = "Código incorrecto. Probá nuevamente."
                                pin = ""
                            }
                        },
                        modifier = Modifier.weight(1f),
                    )
                }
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

@Composable
private fun PinKeyButton(
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    var focused by remember { mutableStateOf(false) }

    Box(
        modifier = modifier
            .height(52.dp)
            .scale(if (focused) 1.07f else 1f)
            .clip(RoundedCornerShape(14.dp))
            .background(if (focused) TvPatoColors.Cyan else TvPatoColors.BgElevated)
            .border(
                width = if (focused) 2.5.dp else 1.dp,
                color = if (focused) Color.White else TvPatoColors.Border,
                shape = RoundedCornerShape(14.dp),
            )
            .onFocusChanged { focused = it.isFocused }
            .focusable()
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            text = label,
            color = if (focused) TvPatoColors.BgPrimary else Color.White,
            fontSize = 20.sp,
            fontWeight = FontWeight.ExtraBold,
        )
    }
}

@Composable
private fun PinIconKeyButton(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    contentDescription: String,
    tint: Color,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    var focused by remember { mutableStateOf(false) }

    Box(
        modifier = modifier
            .height(52.dp)
            .scale(if (focused) 1.07f else 1f)
            .clip(RoundedCornerShape(14.dp))
            .background(if (focused) tint else TvPatoColors.BgElevated)
            .border(
                width = if (focused) 2.5.dp else 1.dp,
                color = if (focused) Color.White else TvPatoColors.Border,
                shape = RoundedCornerShape(14.dp),
            )
            .onFocusChanged { focused = it.isFocused }
            .focusable()
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            imageVector = icon,
            contentDescription = contentDescription,
            tint = if (focused) TvPatoColors.BgPrimary else tint,
            modifier = Modifier.size(22.dp),
        )
    }
}
