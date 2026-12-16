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
import androidx.compose.material.icons.filled.Smartphone
import androidx.compose.material.icons.filled.TabletAndroid
import androidx.compose.material.icons.filled.Tv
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tvpato.tv.R
import com.tvpato.tv.data.DeviceProfile

@Composable
fun DevicePickerScreen(
    currentDevice: DeviceProfile?,
    installedVersion: String,
    versionChecked: Boolean,
    hasUpdate: Boolean,
    remoteVersion: String?,
    onSelectDevice: (DeviceProfile) -> Unit,
) {
    val config = LocalConfiguration.current
    val isWide = config.screenWidthDp >= 720
    val firstFocus = remember { FocusRequester() }

    LaunchedEffect(Unit) {
        runCatching { firstFocus.requestFocus() }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    listOf(Color(0xFF050812), Color(0xFF0A1224), Color(0xFF060911)),
                ),
            )
            .statusBarsPadding()
            .navigationBarsPadding()
            .padding(horizontal = 24.dp, vertical = 20.dp),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 980.dp)
                .fillMaxWidth()
                .verticalScroll(rememberScrollState()),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Image(
                painter = painterResource(id = R.drawable.tv_pato_logo),
                contentDescription = "TV Pato",
                modifier = Modifier
                    .size(72.dp)
                    .clip(RoundedCornerShape(18.dp))
                    .border(1.5.dp, TvPatoColors.Cyan.copy(alpha = 0.55f), RoundedCornerShape(18.dp)),
            )

            Spacer(modifier = Modifier.height(14.dp))

            Text(
                text = "¿Desde dónde estás mirando TV Pato?",
                color = Color.White,
                fontSize = if (isWide) 28.sp else 22.sp,
                fontWeight = FontWeight.Black,
                textAlign = TextAlign.Center,
            )

            Spacer(modifier = Modifier.height(6.dp))

            Text(
                text = "Elegí tu dispositivo para adaptar los botones, el tamaño y los controles a tu pantalla.",
                color = TvPatoColors.TextSecondary,
                fontSize = 13.sp,
                textAlign = TextAlign.Center,
            )

            Spacer(modifier = Modifier.height(26.dp))

            if (isWide) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(18.dp),
                ) {
                    DeviceCard(
                        profile = DeviceProfile.FIRE_TV,
                        icon = Icons.Default.Tv,
                        accent = TvPatoColors.Cyan,
                        badge = "CONTROL REMOTO",
                        isSelected = currentDevice == DeviceProfile.FIRE_TV,
                        onClick = { onSelectDevice(DeviceProfile.FIRE_TV) },
                        modifier = Modifier
                            .weight(1f)
                            .focusRequester(firstFocus),
                    )
                    DeviceCard(
                        profile = DeviceProfile.MOBILE,
                        icon = Icons.Default.Smartphone,
                        accent = TvPatoColors.Emerald,
                        badge = "TÁCTIL",
                        isSelected = currentDevice == DeviceProfile.MOBILE,
                        onClick = { onSelectDevice(DeviceProfile.MOBILE) },
                        modifier = Modifier.weight(1f),
                    )
                    DeviceCard(
                        profile = DeviceProfile.TABLET,
                        icon = Icons.Default.TabletAndroid,
                        accent = TvPatoColors.Gold,
                        badge = "PANTALLA DIVIDIDA",
                        isSelected = currentDevice == DeviceProfile.TABLET,
                        onClick = { onSelectDevice(DeviceProfile.TABLET) },
                        modifier = Modifier.weight(1f),
                    )
                }
            } else {
                Column(
                    modifier = Modifier.fillMaxWidth(),
                    verticalArrangement = Arrangement.spacedBy(14.dp),
                ) {
                    DeviceCard(
                        profile = DeviceProfile.FIRE_TV,
                        icon = Icons.Default.Tv,
                        accent = TvPatoColors.Cyan,
                        badge = "CONTROL REMOTO",
                        isSelected = currentDevice == DeviceProfile.FIRE_TV,
                        onClick = { onSelectDevice(DeviceProfile.FIRE_TV) },
                        modifier = Modifier
                            .fillMaxWidth()
                            .focusRequester(firstFocus),
                    )
                    DeviceCard(
                        profile = DeviceProfile.MOBILE,
                        icon = Icons.Default.Smartphone,
                        accent = TvPatoColors.Emerald,
                        badge = "TÁCTIL",
                        isSelected = currentDevice == DeviceProfile.MOBILE,
                        onClick = { onSelectDevice(DeviceProfile.MOBILE) },
                        modifier = Modifier.fillMaxWidth(),
                    )
                    DeviceCard(
                        profile = DeviceProfile.TABLET,
                        icon = Icons.Default.TabletAndroid,
                        accent = TvPatoColors.Gold,
                        badge = "PANTALLA DIVIDIDA",
                        isSelected = currentDevice == DeviceProfile.TABLET,
                        onClick = { onSelectDevice(DeviceProfile.TABLET) },
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
            }

            Spacer(modifier = Modifier.height(18.dp))

            Text(
                text = "Podés cambiar de dispositivo cuando quieras desde el menú superior.",
                color = TvPatoColors.TextSecondary.copy(alpha = 0.75f),
                fontSize = 11.sp,
                textAlign = TextAlign.Center,
            )
            Spacer(modifier = Modifier.height(12.dp))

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
private fun DeviceCard(
    profile: DeviceProfile,
    icon: ImageVector,
    accent: Color,
    badge: String,
    isSelected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    var focused by remember { mutableStateOf(false) }

    Column(
        modifier = modifier
            .scale(if (focused) 1.05f else 1f)
            .clip(RoundedCornerShape(22.dp))
            .background(
                if (focused) {
                    Brush.verticalGradient(listOf(accent.copy(alpha = 0.22f), TvPatoColors.BgElevated))
                } else {
                    Brush.verticalGradient(listOf(TvPatoColors.BgSurface, Color(0xFF0A101E)))
                },
            )
            .border(
                width = if (focused || isSelected) 2.5.dp else 1.dp,
                color = when {
                    focused -> accent
                    isSelected -> accent.copy(alpha = 0.7f)
                    else -> TvPatoColors.Border
                },
                shape = RoundedCornerShape(22.dp),
            )
            .onFocusChanged { focused = it.isFocused }
            .focusable()
            .clickable(onClick = onClick)
            .padding(horizontal = 20.dp, vertical = 22.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Box(
            modifier = Modifier
                .size(64.dp)
                .clip(CircleShape)
                .background(accent.copy(alpha = 0.16f))
                .border(1.5.dp, accent.copy(alpha = 0.55f), CircleShape),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                imageVector = icon,
                contentDescription = profile.title,
                tint = accent,
                modifier = Modifier.size(34.dp),
            )
        }

        Spacer(modifier = Modifier.height(14.dp))

        Box(
            modifier = Modifier
                .clip(RoundedCornerShape(50))
                .background(accent.copy(alpha = 0.14f))
                .padding(horizontal = 10.dp, vertical = 3.dp),
        ) {
            Text(
                text = badge,
                color = accent,
                fontSize = 10.sp,
                fontWeight = FontWeight.ExtraBold,
                letterSpacing = 1.sp,
            )
        }

        Spacer(modifier = Modifier.height(10.dp))

        Text(
            text = profile.title,
            color = Color.White,
            fontSize = 18.sp,
            fontWeight = FontWeight.ExtraBold,
            textAlign = TextAlign.Center,
        )

        Spacer(modifier = Modifier.height(6.dp))

        Text(
            text = profile.subtitle,
            color = TvPatoColors.TextSecondary,
            fontSize = 12.sp,
            textAlign = TextAlign.Center,
            lineHeight = 17.sp,
        )
    }
}
