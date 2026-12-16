package com.tvpato.tv.ui

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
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
import com.tvpato.tv.data.ChannelEpg
import com.tvpato.tv.data.ParentalControl
import com.tvpato.tv.data.RegionTab
import com.tvpato.tv.player.NativeTvPlayer

@Composable
fun MobileHomeScreen(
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

    var searchOpen by remember { mutableStateOf(false) }
    val filtered = state.filteredChannels

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(TvPatoColors.BgPrimary)
            .statusBarsPadding(),
    ) {
        // Slim Mobile Top Bar
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(TvPatoColors.BgSurface)
                .padding(horizontal = 12.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Image(
                    painter = painterResource(id = R.drawable.tv_pato_logo),
                    contentDescription = "TV Pato",
                    modifier = Modifier
                        .size(34.dp)
                        .clip(RoundedCornerShape(9.dp))
                        .border(1.dp, TvPatoColors.Cyan.copy(alpha = 0.5f), RoundedCornerShape(9.dp)),
                )
                Column {
                    Text("TV Pato", color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = 16.sp)
                    Text(
                        text = if (state.isUpToDate) "v${state.installedVersionName} · ✓ Al día" else "v${state.installedVersionName}",
                        color = if (state.isUpToDate) TvPatoColors.Emerald else TvPatoColors.TextSecondary,
                        fontSize = 10.sp,
                        fontWeight = FontWeight.SemiBold,
                    )
                }
            }

            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                if (state.adultUnlocked) {
                    IconButton(onClick = viewModel::lockAdult, modifier = Modifier.tvFocusRing(RoundedCornerShape(10.dp))) {
                        Icon(Icons.Default.LockOpen, contentDescription = "Bloquear +18", tint = TvPatoColors.Gold, modifier = Modifier.size(20.dp))
                    }
                }
                IconButton(onClick = viewModel::openDevicePicker, modifier = Modifier.tvFocusRing(RoundedCornerShape(10.dp))) {
                    Icon(Icons.Default.Devices, contentDescription = "Cambiar dispositivo", tint = TvPatoColors.Cyan, modifier = Modifier.size(20.dp))
                }
                IconButton(onClick = viewModel::refreshCatalog, modifier = Modifier.tvFocusRing(RoundedCornerShape(10.dp))) {
                    Icon(Icons.Default.Refresh, contentDescription = "Actualizar", tint = Color.White, modifier = Modifier.size(20.dp))
                }
                IconButton(onClick = viewModel::logout, modifier = Modifier.tvFocusRing(RoundedCornerShape(10.dp))) {
                    Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = "Salir", tint = TvPatoColors.TextSecondary, modifier = Modifier.size(20.dp))
                }
            }
        }

        // Region + Películas Pills (Películas right after Argentina)
        LazyRow(
            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            items(RegionTab.entries) { tab ->
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    MobilePill(
                        label = tab.label,
                        selected = state.activeSection == AppSection.LIVE && state.region == tab,
                        onClick = { viewModel.selectRegion(tab) },
                    )
                    if (tab == RegionTab.AR) {
                        MobilePill(
                            label = "Películas",
                            selected = state.activeSection == AppSection.MOVIES,
                            onClick = viewModel::openMoviesSection,
                        )
                    }
                }
            }
        }

        if (state.activeSection == AppSection.MOVIES) {
            MoviesCatalogView(
                state = state,
                viewModel = viewModel,
                isTv = false,
                modifier = Modifier.weight(1f),
            )
        } else {
        // Sticky Top ExoPlayer on Mobile
        Box(modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)) {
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
        }

        // Collapsible Mobile Search
        if (searchOpen || state.searchQuery.isNotBlank()) {
            OutlinedTextField(
                value = state.searchQuery,
                onValueChange = viewModel::setSearchQuery,
                placeholder = { Text("Buscar canal...", fontSize = 13.sp) },
                singleLine = true,
                trailingIcon = {
                    IconButton(onClick = {
                        viewModel.setSearchQuery("")
                        searchOpen = false
                    }) {
                        Icon(Icons.Default.Close, contentDescription = "Cerrar búsqueda")
                    }
                },
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 10.dp, vertical = 4.dp),
            )
        }

        LazyRow(
            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            item {
                MobilePill(
                    label = "Todos (${filtered.size})",
                    selected = state.selectedCategory == "Todos",
                    onClick = { viewModel.selectCategory("Todos") },
                )
            }
            items(state.categories) { cat ->
                val isAdult = ParentalControl.isAdultCategory(cat.name)
                val label = if (isAdult && !state.adultUnlocked) "🔒 ${cat.name}" else cat.name
                MobilePill(
                    label = label,
                    selected = state.selectedCategory == cat.name,
                    onClick = { viewModel.selectCategory(cat.name) },
                )
            }
        }

        // Scrollable 2-Column Channel Grid
        Box(modifier = Modifier.weight(1f)) {
            if (state.loadingCatalog) {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = TvPatoColors.Cyan)
                }
            } else {
                LazyVerticalGrid(
                    columns = GridCells.Fixed(2),
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.fillMaxSize(),
                ) {
                    items(filtered, key = { it.id }) { channel ->
                        MobileChannelCard(
                            channel = channel,
                            epg = state.getEpgFor(channel),
                            isActive = state.activeChannel?.id == channel.id,
                            isFavorite = state.favoriteIds.contains(channel.id),
                            onClick = { viewModel.playChannel(channel) },
                            onToggleFavorite = { viewModel.toggleFavorite(channel) },
                        )
                    }
                }
            }
        }
        }

        // Thumb-friendly Android Bottom Navigation Bar
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(TvPatoColors.BgSurface)
                .border(0.5.dp, TvPatoColors.Border)
                .navigationBarsPadding()
                .padding(vertical = 8.dp),
            horizontalArrangement = Arrangement.SpaceAround,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            MobileBottomTab(
                icon = Icons.Default.LiveTv,
                label = "En Vivo",
                active = state.activeSection == AppSection.LIVE && state.selectedCategory != "Favoritos" && !searchOpen,
                onClick = {
                    searchOpen = false
                    viewModel.openLiveSection()
                    viewModel.selectCategory("Todos")
                },
            )
            MobileBottomTab(
                icon = Icons.Default.Movie,
                label = "Películas",
                active = state.activeSection == AppSection.MOVIES,
                onClick = {
                    searchOpen = false
                    viewModel.openMoviesSection()
                },
            )
            MobileBottomTab(
                icon = Icons.Default.Favorite,
                label = "Favoritos",
                active = state.activeSection == AppSection.LIVE && state.selectedCategory == "Favoritos",
                onClick = {
                    searchOpen = false
                    viewModel.openLiveSection()
                    viewModel.selectCategory("Favoritos")
                },
            )
            MobileBottomTab(
                icon = Icons.Default.Search,
                label = "Buscar",
                active = searchOpen,
                onClick = { searchOpen = !searchOpen },
            )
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
private fun MobilePill(
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
) {
    Box(
        modifier = Modifier
            .tvFocusRing(RoundedCornerShape(50))
            .clip(RoundedCornerShape(50))
            .background(if (selected) TvPatoColors.Cyan else TvPatoColors.BgSurface)
            .border(1.dp, if (selected) TvPatoColors.Cyan else TvPatoColors.Border, RoundedCornerShape(50))
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 6.dp),
    ) {
        Text(
            text = label,
            color = if (selected) TvPatoColors.BgPrimary else TvPatoColors.TextPrimary,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
        )
    }
}

@Composable
private fun MobileChannelCard(
    channel: Channel,
    epg: ChannelEpg?,
    isActive: Boolean,
    isFavorite: Boolean,
    onClick: () -> Unit,
    onToggleFavorite: () -> Unit,
) {
    Column(
        modifier = Modifier
            .tvFocusRing(RoundedCornerShape(14.dp))
            .clip(RoundedCornerShape(14.dp))
            .background(TvPatoColors.BgSurface)
            .border(
                width = if (isActive) 2.dp else 1.dp,
                color = if (isActive) TvPatoColors.Cyan else TvPatoColors.Border,
                shape = RoundedCornerShape(14.dp),
            )
            .clickable(onClick = onClick),
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .aspectRatio(16f / 9f)
                .background(Color(0xFF070B14))
                .padding(10.dp),
            contentAlignment = Alignment.Center,
        ) {
            ChannelLogoBox(
                name = channel.name,
                logoUrl = channel.logo,
                fontSize = 18.sp,
                modifier = Modifier.size(width = 76.dp, height = 52.dp),
            )

            IconButton(
                onClick = onToggleFavorite,
                modifier = Modifier.align(Alignment.TopEnd).size(28.dp),
            ) {
                Icon(
                    imageVector = if (isFavorite) Icons.Default.Favorite else Icons.Default.FavoriteBorder,
                    contentDescription = "Favorito",
                    tint = if (isFavorite) TvPatoColors.Cyan else TvPatoColors.TextSecondary,
                    modifier = Modifier.size(16.dp),
                )
            }
        }

        Column(modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp)) {
            Text(
                text = channel.name,
                color = Color.White,
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                text = epg?.current?.title ?: channel.group,
                color = if (epg?.current != null) TvPatoColors.Cyan else TvPatoColors.TextSecondary,
                fontSize = 10.sp,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

@Composable
private fun MobileBottomTab(
    icon: ImageVector,
    label: String,
    active: Boolean,
    onClick: () -> Unit,
) {
    Column(
        modifier = Modifier
            .tvFocusRing(RoundedCornerShape(10.dp))
            .clip(RoundedCornerShape(10.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 2.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Icon(
            imageVector = icon,
            contentDescription = label,
            tint = if (active) TvPatoColors.Cyan else TvPatoColors.TextSecondary,
            modifier = Modifier.size(22.dp),
        )
        Text(
            text = label,
            color = if (active) TvPatoColors.Cyan else TvPatoColors.TextSecondary,
            fontSize = 10.sp,
            fontWeight = FontWeight.SemiBold,
        )
    }
}
