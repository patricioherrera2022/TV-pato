package com.tvpato.tv.ui

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.automirrored.filled.ViewList
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.tvpato.tv.MainUiState
import com.tvpato.tv.MainViewModel
import com.tvpato.tv.R
import com.tvpato.tv.data.AppSection
import com.tvpato.tv.data.Channel
import com.tvpato.tv.data.ParentalControl
import com.tvpato.tv.data.RegionTab
import com.tvpato.tv.data.TvLayoutStyle
import com.tvpato.tv.player.NativeTvPlayer

@Composable
fun FireTvHomeScreen(
    state: MainUiState,
    viewModel: MainViewModel,
    playPauseToggleSignal: Int,
) {
    // Fullscreen ExoPlayer takes 100% of the TV screen with Zapping OSD + Side Mini-Guide
    if (state.isFullscreen && state.activeChannel != null) {
        NativeTvPlayer(
            channel = state.activeChannel,
            epg = state.getEpgFor(state.activeChannel),
            api = viewModel.api,
            isFavorite = state.favoriteIds.contains(state.activeChannel.id),
            isFullscreen = true,
            playPauseToggleSignal = playPauseToggleSignal,
            onToggleFavorite = viewModel::toggleFavorite,
            onPrevChannel = viewModel::playPrevChannel,
            onNextChannel = viewModel::playNextChannel,
            onToggleFullscreen = { viewModel.setFullscreen(false) },
            channels = state.filteredChannels,
            epgMap = state.epg,
            onSelectChannel = viewModel::playChannel,
        )
        return
    }

    val clock = rememberLiveClock()

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF060A14)),
    ) {
        // Subtle atmospheric backdrop (KrakenTV style) when in Rows mode
        if (state.tvLayoutStyle == TvLayoutStyle.ROWS_CAROUSEL) {
            Image(
                painter = painterResource(id = R.drawable.christmas_splash),
                contentDescription = null,
                contentScale = ContentScale.Crop,
                modifier = Modifier
                    .fillMaxSize()
                    .alpha(0.24f),
            )
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(
                        Brush.horizontalGradient(
                            listOf(
                                Color(0xF5060A14),
                                Color(0xCC060A14),
                                Color(0x88060A14),
                            ),
                        ),
                    ),
            )
        }

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 20.dp, vertical = 14.dp),
        ) {
            // Top TV Header Bar
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                // Brand
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Image(
                        painter = painterResource(id = R.drawable.tv_pato_logo),
                        contentDescription = "TV Pato",
                        modifier = Modifier
                            .size(40.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .border(1.5.dp, TvPatoColors.Cyan.copy(alpha = 0.6f), RoundedCornerShape(10.dp)),
                    )
                    Text(
                        text = "TV PATO",
                        color = Color.White,
                        fontSize = 20.sp,
                        fontWeight = FontWeight.Black,
                        letterSpacing = 0.8.sp,
                    )
                }

                // Center Pill Bar: Layout Mode Switcher + Regions (scrollable so right controls never clip)
                LazyRow(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    modifier = Modifier
                        .weight(1f)
                        .padding(horizontal = 10.dp)
                        .clip(RoundedCornerShape(50))
                        .background(Color(0xCC0D1426))
                        .border(1.dp, TvPatoColors.Border, RoundedCornerShape(50))
                        .padding(horizontal = 8.dp, vertical = 5.dp),
                ) {
                    item {
                        TvTopPill(
                            label = "Guía 3 Col",
                            icon = Icons.AutoMirrored.Filled.ViewList,
                            selected = state.tvLayoutStyle == TvLayoutStyle.GUIDE_3COL,
                            accent = TvPatoColors.Cyan,
                            onClick = { viewModel.setTvLayoutStyle(TvLayoutStyle.GUIDE_3COL) },
                        )
                    }
                    item {
                        TvTopPill(
                            label = "Filas TV",
                            icon = Icons.Default.GridView,
                            selected = state.tvLayoutStyle == TvLayoutStyle.ROWS_CAROUSEL,
                            accent = TvPatoColors.Gold,
                            onClick = { viewModel.setTvLayoutStyle(TvLayoutStyle.ROWS_CAROUSEL) },
                        )
                    }
                    item {
                        Box(
                            modifier = Modifier
                                .width(1.dp)
                                .height(20.dp)
                                .background(TvPatoColors.Border),
                        )
                    }
                    items(RegionTab.entries) { tab ->
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            TvTopPill(
                                label = tab.label,
                                icon = null,
                                selected = state.activeSection == AppSection.LIVE && state.region == tab,
                                accent = TvPatoColors.Cyan,
                                onClick = { viewModel.selectRegion(tab) },
                            )
                            if (tab == RegionTab.AR) {
                                TvTopPill(
                                    label = "Películas",
                                    icon = Icons.Default.Movie,
                                    selected = state.activeSection == AppSection.MOVIES,
                                    accent = TvPatoColors.Gold,
                                    onClick = viewModel::openMoviesSection,
                                )
                            }
                        }
                    }
                }

                // Right: Greeting, Clock & Device Switcher
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Column(horizontalAlignment = Alignment.End) {
                        Text(
                            text = "TV Pato v${state.installedVersionName}",
                            color = Color.White,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            text = if (state.isUpToDate) "$clock · ✓ Al día" else clock,
                            color = if (state.isUpToDate) TvPatoColors.Emerald else TvPatoColors.Cyan,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.ExtraBold,
                        )
                    }

                    TvIconAction(
                        icon = Icons.Default.Devices,
                        contentDescription = "Cambiar dispositivo",
                        tint = TvPatoColors.Gold,
                        onClick = viewModel::openDevicePicker,
                    )
                    TvIconAction(
                        icon = Icons.AutoMirrored.Filled.Logout,
                        contentDescription = "Cerrar sesión",
                        tint = TvPatoColors.TextSecondary,
                        onClick = viewModel::logout,
                    )
                }
            }

            Spacer(modifier = Modifier.height(14.dp))

            // Main Content Area
            if (state.activeSection == AppSection.MOVIES) {
                MoviesCatalogView(
                    state = state,
                    viewModel = viewModel,
                    isTv = true,
                    modifier = Modifier.weight(1f),
                )
            } else if (state.loadingCatalog) {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        CircularProgressIndicator(color = TvPatoColors.Cyan, strokeWidth = 3.dp)
                        Spacer(modifier = Modifier.height(12.dp))
                        Text("Cargando guía de canales...", color = TvPatoColors.TextSecondary, fontSize = 14.sp)
                    }
                }
            } else if (state.tvLayoutStyle == TvLayoutStyle.GUIDE_3COL) {
                FireTvThreeColumnGuide(
                    state = state,
                    viewModel = viewModel,
                    playPauseToggleSignal = playPauseToggleSignal,
                    modifier = Modifier.weight(1f),
                )
            } else {
                FireTvRowsHome(
                    state = state,
                    viewModel = viewModel,
                    modifier = Modifier.weight(1f),
                )
            }
        }
    }

    if (state.showPinDialog) {
        ParentalPinDialog(
            onDismiss = viewModel::dismissPinDialog,
            onVerify = viewModel::verifyPin,
        )
    }
}

/**
 * MODO 1 (Foto 2 — PlayTV):
 * Columna 1: Categorías (destacado cian)
 * Columna 2: Canales numerados (destacado rojo/cian)
 * Columna 3: Video ExoPlayer en vivo + EPG + botón Pantalla Completa
 */
@Composable
private fun FireTvThreeColumnGuide(
    state: MainUiState,
    viewModel: MainViewModel,
    playPauseToggleSignal: Int,
    modifier: Modifier = Modifier,
) {
    val channels = state.filteredChannels
    val allCategories = remember(state.categories, state.favoriteIds.size, state.channels.size) {
        buildList {
            add("Todos")
            add("Favoritos")
            addAll(state.categories.map { it.name })
        }
    }

    Row(
        modifier = modifier.fillMaxSize(),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        // COLUMN 1: Categories
        LazyColumn(
            modifier = Modifier
                .weight(0.24f)
                .fillMaxHeight()
                .clip(RoundedCornerShape(16.dp))
                .background(Color(0xCC0B1120))
                .border(1.dp, TvPatoColors.Border, RoundedCornerShape(16.dp))
                .padding(8.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            items(allCategories) { cat ->
                val selected = state.selectedCategory == cat
                val isAdult = ParentalControl.isAdultCategory(cat)
                val label = when {
                    cat == "Favoritos" -> "★ Favoritos (${state.favoriteIds.size})"
                    isAdult && !state.adultUnlocked -> "🔒 $cat"
                    else -> cat.uppercase()
                }
                var focused by remember { mutableStateOf(false) }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(
                            when {
                                focused -> TvPatoColors.Cyan
                                selected -> TvPatoColors.Cyan.copy(alpha = 0.25f)
                                else -> Color.Transparent
                            },
                        )
                        .border(
                            width = if (focused || selected) 1.5.dp else 0.dp,
                            color = if (focused || selected) TvPatoColors.Cyan else Color.Transparent,
                            shape = RoundedCornerShape(10.dp),
                        )
                        .onFocusChanged { focused = it.isFocused }
                        .focusable()
                        .clickable { viewModel.selectCategory(cat) }
                        .padding(horizontal = 12.dp, vertical = 11.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Icon(
                        imageVector = if (cat == "Favoritos") Icons.Default.Favorite else Icons.Default.LiveTv,
                        contentDescription = null,
                        tint = if (focused) TvPatoColors.BgPrimary else TvPatoColors.Cyan,
                        modifier = Modifier.size(16.dp),
                    )
                    Text(
                        text = label,
                        color = if (focused) TvPatoColors.BgPrimary else Color.White,
                        fontSize = 13.sp,
                        fontWeight = if (focused || selected) FontWeight.ExtraBold else FontWeight.SemiBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
        }

        // COLUMN 2: Numbered Channels List
        LazyColumn(
            modifier = Modifier
                .weight(0.32f)
                .fillMaxHeight()
                .clip(RoundedCornerShape(16.dp))
                .background(Color(0xCC0B1120))
                .border(1.dp, TvPatoColors.Border, RoundedCornerShape(16.dp))
                .padding(8.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            itemsIndexed(channels, key = { _, ch -> ch.id }) { index, ch ->
                val isPlaying = state.activeChannel?.id == ch.id
                var focused by remember { mutableStateOf(false) }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(
                            when {
                                focused -> Color(0xFFC81E2B) // Bold PlayTV crimson focus highlight
                                isPlaying -> TvPatoColors.BgElevated
                                else -> Color(0x660F172A)
                            },
                        )
                        .border(
                            width = if (focused || isPlaying) 1.5.dp else 0.5.dp,
                            color = when {
                                focused -> Color(0xFFFF6B6B)
                                isPlaying -> TvPatoColors.Cyan
                                else -> TvPatoColors.Border.copy(alpha = 0.4f)
                            },
                            shape = RoundedCornerShape(10.dp),
                        )
                        .onFocusChanged { focused = it.isFocused }
                        .focusable()
                        .clickable {
                            if (isPlaying) {
                                viewModel.setFullscreen(true)
                            } else {
                                viewModel.playChannel(ch)
                            }
                        }
                        .padding(horizontal = 10.dp, vertical = 9.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    ChannelLogoBox(
                        name = ch.name,
                        logoUrl = ch.logo,
                        fontSize = 10.sp,
                        modifier = Modifier.size(width = 42.dp, height = 28.dp),
                    )

                    Text(
                        text = "${index + 1}. ${ch.name}",
                        color = Color.White,
                        fontSize = 14.sp,
                        fontWeight = if (focused || isPlaying) FontWeight.ExtraBold else FontWeight.Medium,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f),
                    )

                    if (isPlaying) {
                        Box(
                            modifier = Modifier
                                .size(8.dp)
                                .clip(CircleShape)
                                .background(TvPatoColors.Cyan),
                        )
                    }
                }
            }
        }

        // COLUMN 3: Live Video Preview + EPG + Fullscreen CTA
        Column(
            modifier = Modifier
                .weight(0.44f)
                .fillMaxHeight(),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            NativeTvPlayer(
                channel = state.activeChannel,
                epg = state.getEpgFor(state.activeChannel),
                api = viewModel.api,
                isFavorite = state.activeChannel != null && state.favoriteIds.contains(state.activeChannel.id),
                isFullscreen = false,
                playPauseToggleSignal = playPauseToggleSignal,
                onToggleFavorite = viewModel::toggleFavorite,
                onPrevChannel = viewModel::playPrevChannel,
                onNextChannel = viewModel::playNextChannel,
                onToggleFullscreen = { viewModel.setFullscreen(true) },
                modifier = Modifier.weight(0.60f),
            )

            // Info + Fullscreen Card
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(0.40f)
                    .clip(RoundedCornerShape(14.dp))
                    .background(Color(0xCC0B1120))
                    .border(1.dp, TvPatoColors.Border, RoundedCornerShape(14.dp))
                    .padding(horizontal = 12.dp, vertical = 10.dp),
                verticalArrangement = Arrangement.SpaceBetween,
            ) {
                Column {
                    val active = state.activeChannel
                    val epg = state.getEpgFor(active)
                    Text(
                        text = active?.name ?: "Seleccioná un canal",
                        color = Color.White,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.ExtraBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    Text(
                        text = epg?.current?.title?.let { "AHORA: $it" }
                            ?: "${active?.group ?: "TV en Vivo"} · ${channels.size} canales",
                        color = TvPatoColors.Cyan,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    TvActionButton(
                        label = "Pantalla Completa",
                        icon = Icons.Default.Fullscreen,
                        primary = true,
                        onClick = { viewModel.setFullscreen(true) },
                        modifier = Modifier.weight(1f),
                    )
                    TvActionButton(
                        label = "CH+",
                        icon = Icons.Default.SkipNext,
                        primary = false,
                        onClick = viewModel::playNextChannel,
                    )
                }
            }
        }
    }
}

/**
 * MODO 2 (Foto 1 — KrakenTV):
 * Rail lateral de íconos + Filas horizontales grandes agrupadas por categoría
 */
@Composable
private fun FireTvRowsHome(
    state: MainUiState,
    viewModel: MainViewModel,
    modifier: Modifier = Modifier,
) {
    val grouped = remember(state.filteredChannels) {
        state.filteredChannels
            .groupBy { it.group.ifBlank { "Destacados" } }
            .entries
            .sortedByDescending { it.value.size }
    }

    Row(
        modifier = modifier.fillMaxSize(),
        horizontalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        // Left Vertical Icon Rail (KrakenTV style)
        Column(
            modifier = Modifier
                .width(58.dp)
                .fillMaxHeight()
                .padding(vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            TvRailIcon(
                icon = Icons.Default.Home,
                label = "Inicio",
                active = state.selectedCategory == "Todos",
                onClick = { viewModel.selectCategory("Todos") },
            )
            TvRailIcon(
                icon = Icons.Default.Favorite,
                label = "Favoritos",
                active = state.selectedCategory == "Favoritos",
                onClick = { viewModel.selectCategory("Favoritos") },
            )
            TvRailIcon(
                icon = Icons.Default.Public,
                label = "Argentina",
                active = state.region == RegionTab.AR,
                onClick = { viewModel.selectRegion(RegionTab.AR) },
            )
            TvRailIcon(
                icon = Icons.Default.SportsSoccer,
                label = "Deportes",
                active = state.selectedCategory.contains("Deporte", ignoreCase = true),
                onClick = {
                    val sportCat = state.categories.firstOrNull { it.name.contains("Deporte", ignoreCase = true) }?.name
                    if (sportCat != null) viewModel.selectCategory(sportCat)
                },
            )
            TvRailIcon(
                icon = Icons.Default.Newspaper,
                label = "Noticias",
                active = state.selectedCategory.contains("Noticia", ignoreCase = true),
                onClick = {
                    val newsCat = state.categories.firstOrNull { it.name.contains("Noticia", ignoreCase = true) }?.name
                    if (newsCat != null) viewModel.selectCategory(newsCat)
                },
            )
            TvRailIcon(
                icon = Icons.AutoMirrored.Filled.ViewList,
                label = "Guía 3 Col",
                active = false,
                onClick = { viewModel.setTvLayoutStyle(TvLayoutStyle.GUIDE_3COL) },
            )
        }

        // Horizontal Channel Rows by Category
        LazyColumn(
            modifier = Modifier.weight(1f).fillMaxHeight(),
            verticalArrangement = Arrangement.spacedBy(18.dp),
            contentPadding = PaddingValues(bottom = 24.dp),
        ) {
            items(grouped, key = { it.key }) { (categoryName, catChannels) ->
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(
                        text = categoryName.uppercase(),
                        color = Color.White,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Black,
                        letterSpacing = 0.8.sp,
                    )

                    LazyRow(
                        horizontalArrangement = Arrangement.spacedBy(14.dp),
                    ) {
                        items(catChannels, key = { it.id }) { channel ->
                            KrakenTvChannelTile(
                                channel = channel,
                                isActive = state.activeChannel?.id == channel.id,
                                onClick = {
                                    viewModel.playChannel(channel)
                                    viewModel.setFullscreen(true)
                                },
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun KrakenTvChannelTile(
    channel: Channel,
    isActive: Boolean,
    onClick: () -> Unit,
) {
    var focused by remember { mutableStateOf(false) }

    Box(
        modifier = Modifier
            .width(216.dp)
            .height(122.dp)
            .scale(if (focused) 1.07f else 1f)
            .clip(RoundedCornerShape(16.dp))
            .background(
                if (focused) Color(0xDD1A2647) else Color(0xB8111930),
            )
            .border(
                width = if (focused) 2.5.dp else if (isActive) 1.5.dp else 1.dp,
                color = when {
                    focused -> TvPatoColors.Gold
                    isActive -> TvPatoColors.Cyan
                    else -> Color(0x443B4D7A)
                },
                shape = RoundedCornerShape(16.dp),
            )
            .onFocusChanged { focused = it.isFocused }
            .focusable()
            .clickable(onClick = onClick)
            .padding(14.dp),
        contentAlignment = Alignment.Center,
    ) {
        ChannelLogoBox(
            name = channel.name,
            logoUrl = channel.logo,
            fontSize = 22.sp,
            modifier = Modifier
                .fillMaxWidth(0.68f)
                .fillMaxHeight(0.64f)
                .padding(bottom = 10.dp),
        )

        Text(
            text = channel.name,
            color = if (focused) TvPatoColors.Gold else TvPatoColors.TextSecondary,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.align(Alignment.BottomCenter),
        )
    }
}

@Composable
private fun TvTopPill(
    label: String,
    icon: ImageVector?,
    selected: Boolean,
    accent: Color,
    onClick: () -> Unit,
) {
    var focused by remember { mutableStateOf(false) }

    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(5.dp),
        modifier = Modifier
            .clip(RoundedCornerShape(50))
            .background(
                when {
                    focused -> accent
                    selected -> accent.copy(alpha = 0.22f)
                    else -> Color.Transparent
                },
            )
            .border(
                width = if (focused || selected) 1.dp else 0.dp,
                color = if (focused || selected) accent else Color.Transparent,
                shape = RoundedCornerShape(50),
            )
            .onFocusChanged { focused = it.isFocused }
            .focusable()
            .clickable(onClick = onClick)
            .padding(horizontal = 10.dp, vertical = 5.dp),
    ) {
        if (icon != null) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = if (focused) TvPatoColors.BgPrimary else if (selected) accent else Color.White,
                modifier = Modifier.size(14.dp),
            )
        }
        Text(
            text = label,
            color = if (focused) TvPatoColors.BgPrimary else if (selected) Color.White else TvPatoColors.TextSecondary,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
        )
    }
}

@Composable
private fun TvRailIcon(
    icon: ImageVector,
    label: String,
    active: Boolean,
    onClick: () -> Unit,
) {
    var focused by remember { mutableStateOf(false) }

    Box(
        modifier = Modifier
            .size(46.dp)
            .scale(if (focused) 1.12f else 1f)
            .clip(RoundedCornerShape(14.dp))
            .background(
                when {
                    focused -> TvPatoColors.Gold.copy(alpha = 0.25f)
                    active -> TvPatoColors.Cyan.copy(alpha = 0.18f)
                    else -> Color.Transparent
                },
            )
            .border(
                width = if (focused || active) 2.dp else 0.dp,
                color = if (focused) TvPatoColors.Gold else if (active) TvPatoColors.Cyan else Color.Transparent,
                shape = RoundedCornerShape(14.dp),
            )
            .onFocusChanged { focused = it.isFocused }
            .focusable()
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            imageVector = icon,
            contentDescription = label,
            tint = if (focused) TvPatoColors.Gold else if (active) TvPatoColors.Cyan else Color.White,
            modifier = Modifier.size(24.dp),
        )
    }
}

@Composable
private fun TvIconAction(
    icon: ImageVector,
    contentDescription: String,
    tint: Color,
    onClick: () -> Unit,
) {
    var focused by remember { mutableStateOf(false) }
    Box(
        modifier = Modifier
            .size(38.dp)
            .clip(CircleShape)
            .background(if (focused) TvPatoColors.Cyan else Color(0xCC0D1426))
            .border(1.dp, if (focused) TvPatoColors.Cyan else TvPatoColors.Border, CircleShape)
            .onFocusChanged { focused = it.isFocused }
            .focusable()
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            imageVector = icon,
            contentDescription = contentDescription,
            tint = if (focused) TvPatoColors.BgPrimary else tint,
            modifier = Modifier.size(18.dp),
        )
    }
}

@Composable
private fun TvActionButton(
    label: String,
    icon: ImageVector,
    primary: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    var focused by remember { mutableStateOf(false) }

    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.Center,
        modifier = modifier
            .scale(if (focused) 1.04f else 1f)
            .clip(RoundedCornerShape(12.dp))
            .background(
                when {
                    focused -> TvPatoColors.Gold
                    primary -> TvPatoColors.Cyan
                    else -> TvPatoColors.BgElevated
                },
            )
            .border(
                width = if (focused) 2.dp else 1.dp,
                color = if (focused) Color.White else if (primary) TvPatoColors.Cyan else TvPatoColors.Border,
                shape = RoundedCornerShape(12.dp),
            )
            .onFocusChanged { focused = it.isFocused }
            .focusable()
            .clickable(onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 10.dp),
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = if (focused || primary) TvPatoColors.BgPrimary else Color.White,
            modifier = Modifier.size(18.dp),
        )
        Spacer(modifier = Modifier.width(6.dp))
        Text(
            text = label,
            color = if (focused || primary) TvPatoColors.BgPrimary else Color.White,
            fontSize = 13.sp,
            fontWeight = FontWeight.ExtraBold,
            maxLines = 1,
        )
    }
}
