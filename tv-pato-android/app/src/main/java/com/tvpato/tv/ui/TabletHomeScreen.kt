package com.tvpato.tv.ui

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalConfiguration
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
import com.tvpato.tv.data.ParentalControl
import com.tvpato.tv.data.RegionTab
import com.tvpato.tv.player.NativeTvPlayer

@Composable
fun TabletHomeScreen(
    state: MainUiState,
    viewModel: MainViewModel,
    playPauseToggleSignal: Int,
) {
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

    val channels = state.filteredChannels
    val clock = rememberLiveClock()
    val isLandscape = LocalConfiguration.current.screenWidthDp >= 680

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(TvPatoColors.BgPrimary)
            .statusBarsPadding()
            .navigationBarsPadding(),
    ) {
        // Tablet Top Header
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(TvPatoColors.BgSurface)
                .padding(horizontal = 16.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Image(
                    painter = painterResource(id = R.drawable.tv_pato_logo),
                    contentDescription = "TV Pato",
                    modifier = Modifier
                        .size(38.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .border(1.dp, TvPatoColors.Cyan.copy(alpha = 0.5f), RoundedCornerShape(10.dp)),
                )
                Text("TV Pato Tablet", color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
            }

            LazyRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.weight(1f).padding(horizontal = 10.dp),
            ) {
                items(RegionTab.entries) { tab ->
                    val active = state.activeSection == AppSection.LIVE && state.region == tab
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Box(
                            modifier = Modifier
                                .tvFocusRing(RoundedCornerShape(50))
                                .clip(RoundedCornerShape(50))
                                .background(if (active) TvPatoColors.Cyan else TvPatoColors.BgElevated)
                                .clickable { viewModel.selectRegion(tab) }
                                .padding(horizontal = 12.dp, vertical = 6.dp),
                        ) {
                            Text(
                                text = tab.label,
                                color = if (active) TvPatoColors.BgPrimary else Color.White,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                        if (tab == RegionTab.AR) {
                            val moviesActive = state.activeSection == AppSection.MOVIES
                            Box(
                                modifier = Modifier
                                    .tvFocusRing(RoundedCornerShape(50))
                                    .clip(RoundedCornerShape(50))
                                    .background(if (moviesActive) TvPatoColors.Gold else TvPatoColors.BgElevated)
                                    .clickable { viewModel.openMoviesSection() }
                                    .padding(horizontal = 12.dp, vertical = 6.dp),
                            ) {
                                Text(
                                    text = "Películas",
                                    color = if (moviesActive) TvPatoColors.BgPrimary else Color.White,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                        }
                    }
                }
            }

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Text(clock, color = TvPatoColors.Cyan, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                IconButton(onClick = viewModel::openDevicePicker, modifier = Modifier.tvFocusRing(RoundedCornerShape(10.dp))) {
                    Icon(Icons.Default.Devices, contentDescription = "Cambiar dispositivo", tint = TvPatoColors.Gold)
                }
                IconButton(onClick = viewModel::logout, modifier = Modifier.tvFocusRing(RoundedCornerShape(10.dp))) {
                    Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = "Salir", tint = TvPatoColors.TextSecondary)
                }
            }
        }

        // Movies View or Split/Stacked Live TV View
        if (state.activeSection == AppSection.MOVIES) {
            MoviesCatalogView(
                state = state,
                viewModel = viewModel,
                isTv = false,
                modifier = Modifier.weight(1f).padding(top = 8.dp),
            )
        } else if (isLandscape) {
        Row(
            modifier = Modifier
                .fillMaxSize()
                .padding(14.dp),
            horizontalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            // Left Pane (58%)
            Column(
                modifier = Modifier
                    .weight(0.58f)
                    .fillMaxHeight(),
                verticalArrangement = Arrangement.spacedBy(12.dp),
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
                )

                // EPG + Category Filter Strip
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(TvPatoColors.BgSurface)
                        .border(1.dp, TvPatoColors.Border, RoundedCornerShape(16.dp))
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    val active = state.activeChannel
                    val epg = state.getEpgFor(active)
                    Text(
                        text = active?.name ?: "Seleccioná un canal",
                        color = Color.White,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                    Text(
                        text = epg?.current?.title?.let { "AHORA: $it" } ?: (active?.group ?: "TV en Vivo"),
                        color = TvPatoColors.Cyan,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.SemiBold,
                    )
                    LazyRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.weight(1f).padding(horizontal = 10.dp),
            ) {
                        item {
                            TabletCatChip("Todos", state.selectedCategory == "Todos") { viewModel.selectCategory("Todos") }
                        }
                        item {
                            TabletCatChip("★ Favoritos", state.selectedCategory == "Favoritos") { viewModel.selectCategory("Favoritos") }
                        }
                        items(state.categories) { cat ->
                            val isAdult = ParentalControl.isAdultCategory(cat.name)
                            val label = if (isAdult && !state.adultUnlocked) "🔒 ${cat.name}" else cat.name
                            TabletCatChip(label, state.selectedCategory == cat.name) { viewModel.selectCategory(cat.name) }
                        }
                    }
                }
            }

            // Right Pane (42%): Search + Scrollable Channel List
            Column(
                modifier = Modifier
                    .weight(0.42f)
                    .fillMaxHeight()
                    .clip(RoundedCornerShape(16.dp))
                    .background(TvPatoColors.BgSurface)
                    .border(1.dp, TvPatoColors.Border, RoundedCornerShape(16.dp))
                    .padding(10.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                OutlinedTextField(
                    value = state.searchQuery,
                    onValueChange = viewModel::setSearchQuery,
                    placeholder = { Text("Buscar canal (${channels.size})...", fontSize = 13.sp) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )

                if (state.loadingCatalog) {
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        CircularProgressIndicator(color = TvPatoColors.Cyan)
                    }
                } else {
                    LazyColumn(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        itemsIndexed(channels, key = { _, ch -> ch.id }) { idx, ch ->
                            val isPlaying = state.activeChannel?.id == ch.id
                            val isFav = state.favoriteIds.contains(ch.id)
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .tvFocusRing(RoundedCornerShape(12.dp))
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(if (isPlaying) TvPatoColors.BgElevated else Color(0x66060911))
                                    .border(
                                        1.dp,
                                        if (isPlaying) TvPatoColors.Cyan else TvPatoColors.Border.copy(alpha = 0.5f),
                                        RoundedCornerShape(12.dp),
                                    )
                                    .clickable { viewModel.playChannel(ch) }
                                    .padding(horizontal = 10.dp, vertical = 8.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                ChannelLogoBox(
                                    name = ch.name,
                                    logoUrl = ch.logo,
                                    fontSize = 11.sp,
                                    modifier = Modifier.size(width = 44.dp, height = 30.dp),
                                )
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = "${idx + 1}. ${ch.name}",
                                        color = Color.White,
                                        fontSize = 13.sp,
                                        fontWeight = FontWeight.Bold,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                    Text(
                                        text = state.getEpgFor(ch)?.current?.title ?: ch.group,
                                        color = TvPatoColors.TextSecondary,
                                        fontSize = 11.sp,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }
                                IconButton(onClick = { viewModel.toggleFavorite(ch) }, modifier = Modifier.size(30.dp)) {
                                    Icon(
                                        imageVector = if (isFav) Icons.Default.Favorite else Icons.Default.FavoriteBorder,
                                        contentDescription = "Favorito",
                                        tint = if (isFav) TvPatoColors.Cyan else TvPatoColors.TextSecondary,
                                        modifier = Modifier.size(16.dp),
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
        } else {
            // Portrait Tablet Fallback: Player on top + wide channel list below
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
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
                )
                OutlinedTextField(
                    value = state.searchQuery,
                    onValueChange = viewModel::setSearchQuery,
                    placeholder = { Text("Buscar canal (${channels.size})...", fontSize = 13.sp) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                LazyColumn(
                    modifier = Modifier.weight(1f),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    itemsIndexed(channels, key = { _, ch -> ch.id }) { idx, ch ->
                        val isPlaying = state.activeChannel?.id == ch.id
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .tvFocusRing(RoundedCornerShape(12.dp))
                                .clip(RoundedCornerShape(12.dp))
                                .background(if (isPlaying) TvPatoColors.BgElevated else TvPatoColors.BgSurface)
                                .border(1.dp, if (isPlaying) TvPatoColors.Cyan else TvPatoColors.Border, RoundedCornerShape(12.dp))
                                .clickable { viewModel.playChannel(ch) }
                                .padding(horizontal = 10.dp, vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            ChannelLogoBox(name = ch.name, logoUrl = ch.logo, fontSize = 11.sp, modifier = Modifier.size(44.dp, 30.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text("${idx + 1}. ${ch.name}", color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                Text(state.getEpgFor(ch)?.current?.title ?: ch.group, color = TvPatoColors.Cyan, fontSize = 11.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            }
                        }
                    }
                }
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

@Composable
private fun TabletCatChip(label: String, selected: Boolean, onClick: () -> Unit) {
    Box(
        modifier = Modifier
            .tvFocusRing(RoundedCornerShape(10.dp))
            .clip(RoundedCornerShape(10.dp))
            .background(if (selected) TvPatoColors.Cyan else TvPatoColors.BgElevated)
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 6.dp),
    ) {
        Text(
            text = label,
            color = if (selected) TvPatoColors.BgPrimary else Color.White,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
        )
    }
}
