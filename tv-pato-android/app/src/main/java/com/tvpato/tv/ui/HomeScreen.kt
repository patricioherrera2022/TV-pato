package com.tvpato.tv.ui

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.tvpato.tv.MainUiState
import com.tvpato.tv.MainViewModel
import com.tvpato.tv.R
import com.tvpato.tv.data.Channel
import com.tvpato.tv.data.ChannelEpg
import com.tvpato.tv.data.ParentalControl
import com.tvpato.tv.data.RegionTab
import com.tvpato.tv.player.NativeTvPlayer

@Composable
fun HomeScreen(
    state: MainUiState,
    viewModel: MainViewModel,
    playPauseToggleSignal: Int,
) {
    var searchOpen by remember { mutableStateOf(false) }

    // Fullscreen player mode: takes 100% of screen on Fire TV & phones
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
        )
        return
    }

    val filtered = state.filteredChannels

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(TvPatoColors.BgPrimary)
            .statusBarsPadding()
            .navigationBarsPadding(),
    ) {
        // Compact Native Header
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(TvPatoColors.BgSurface)
                .padding(horizontal = 14.dp, vertical = 10.dp),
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
                Column {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Text("TV Pato", color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = 17.sp)
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(50))
                                .background(TvPatoColors.Cyan.copy(alpha = 0.16f))
                                .padding(horizontal = 6.dp, vertical = 1.dp),
                        ) {
                            Text("NATIVO", color = TvPatoColors.Cyan, fontSize = 9.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                    Text(
                        text = state.user?.displayName ?: "En Vivo",
                        color = TvPatoColors.TextSecondary,
                        fontSize = 11.sp,
                    )
                }
            }

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                IconButton(onClick = { searchOpen = !searchOpen }) {
                    Icon(Icons.Default.Search, contentDescription = "Buscar canal", tint = if (searchOpen) TvPatoColors.Cyan else Color.White)
                }
                IconButton(onClick = {
                    val next = if (state.selectedCategory == "Favoritos") "Todos" else "Favoritos"
                    viewModel.selectCategory(next)
                }) {
                    Icon(
                        imageVector = if (state.selectedCategory == "Favoritos") Icons.Default.Favorite else Icons.Default.FavoriteBorder,
                        contentDescription = "Favoritos",
                        tint = if (state.selectedCategory == "Favoritos") TvPatoColors.Cyan else Color.White,
                    )
                }
                if (state.adultUnlocked) {
                    IconButton(onClick = viewModel::lockAdult) {
                        Icon(Icons.Default.LockOpen, contentDescription = "Bloquear +18", tint = TvPatoColors.Gold)
                    }
                }
                IconButton(onClick = viewModel::refreshCatalog) {
                    Icon(Icons.Default.Refresh, contentDescription = "Actualizar", tint = Color.White)
                }
                IconButton(onClick = viewModel::logout) {
                    Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = "Salir", tint = TvPatoColors.TextSecondary)
                }
            }
        }

        // Collapsible Search Input
        if (searchOpen || state.searchQuery.isNotBlank()) {
            OutlinedTextField(
                value = state.searchQuery,
                onValueChange = viewModel::setSearchQuery,
                placeholder = { Text("Buscar canal, categoría o país...", fontSize = 13.sp) },
                singleLine = true,
                trailingIcon = {
                    if (state.searchQuery.isNotEmpty()) {
                        IconButton(onClick = { viewModel.setSearchQuery("") }) {
                            Icon(Icons.Default.Close, contentDescription = "Limpiar")
                        }
                    }
                },
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 14.dp, vertical = 6.dp),
            )
        }

        // Region Tabs
        LazyRow(
            contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            items(RegionTab.entries) { tab ->
                val active = state.region == tab
                TvFocusChip(
                    label = tab.label,
                    selected = active,
                    onClick = { viewModel.selectRegion(tab) },
                )
            }
        }

        // Main scrollable content: Hero ExoPlayer + Category Chips + Channel Grid
        LazyVerticalGrid(
            columns = GridCells.Adaptive(minSize = 152.dp),
            contentPadding = PaddingValues(start = 14.dp, end = 14.dp, bottom = 24.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
            modifier = Modifier.weight(1f),
        ) {
            // Hero ExoPlayer
            item(span = { GridItemSpan(maxLineSpan) }) {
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

            // Category Pills
            item(span = { GridItemSpan(maxLineSpan) }) {
                LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.padding(top = 6.dp, bottom = 2.dp),
                ) {
                    item {
                        TvFocusChip(
                            label = "Todos (${filtered.size})",
                            selected = state.selectedCategory == "Todos",
                            onClick = { viewModel.selectCategory("Todos") },
                        )
                    }
                    items(state.categories) { cat ->
                        val isAdult = ParentalControl.isAdultCategory(cat.name)
                        val label = if (isAdult && !state.adultUnlocked) "🔒 ${cat.name}" else "${cat.name} (${cat.count})"
                        TvFocusChip(
                            label = label,
                            selected = state.selectedCategory == cat.name,
                            onClick = { viewModel.selectCategory(cat.name) },
                        )
                    }
                }
            }

            if (state.loadingCatalog) {
                item(span = { GridItemSpan(maxLineSpan) }) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 40.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        CircularProgressIndicator(color = TvPatoColors.Cyan)
                    }
                }
            } else if (!state.catalogError.isNullOrBlank()) {
                item(span = { GridItemSpan(maxLineSpan) }) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .background(TvPatoColors.RedLive.copy(alpha = 0.12f))
                            .padding(16.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Text(state.catalogError, color = Color(0xFFFCA5A5), fontSize = 13.sp)
                        Spacer(modifier = Modifier.height(8.dp))
                        Button(onClick = viewModel::refreshCatalog) {
                            Text("Reintentar")
                        }
                    }
                }
            } else if (filtered.isEmpty()) {
                item(span = { GridItemSpan(maxLineSpan) }) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 36.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text("No se encontraron canales en esta vista", color = TvPatoColors.TextSecondary, fontSize = 13.sp)
                    }
                }
            } else {
                items(filtered, key = { it.id }) { channel ->
                    ChannelCard(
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

    // Parental PIN 5229 Dialog
    if (state.showPinDialog) {
        ParentalPinDialog(
            onDismiss = viewModel::dismissPinDialog,
            onVerify = viewModel::verifyPin,
        )
    }
}

@Composable
private fun TvFocusChip(
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
) {
    var focused by remember { mutableStateOf(false) }

    Box(
        modifier = Modifier
            .scale(if (focused) 1.06f else 1f)
            .clip(RoundedCornerShape(12.dp))
            .background(
                when {
                    selected -> TvPatoColors.Cyan
                    focused -> TvPatoColors.BgElevated
                    else -> TvPatoColors.BgSurface
                },
            )
            .border(
                width = if (focused) 2.dp else 1.dp,
                color = if (focused || selected) TvPatoColors.Cyan else TvPatoColors.Border,
                shape = RoundedCornerShape(12.dp),
            )
            .onFocusChanged { focused = it.isFocused }
            .focusable()
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 7.dp),
    ) {
        Text(
            text = label,
            color = if (selected) TvPatoColors.BgPrimary else TvPatoColors.TextPrimary,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
            maxLines = 1,
        )
    }
}

@Composable
private fun ChannelCard(
    channel: Channel,
    epg: ChannelEpg?,
    isActive: Boolean,
    isFavorite: Boolean,
    onClick: () -> Unit,
    onToggleFavorite: () -> Unit,
) {
    var focused by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .scale(if (focused) 1.04f else 1f)
            .clip(RoundedCornerShape(16.dp))
            .background(if (focused) TvPatoColors.BgElevated else TvPatoColors.BgSurface)
            .border(
                width = if (focused || isActive) 2.dp else 1.dp,
                color = when {
                    focused -> TvPatoColors.Cyan
                    isActive -> TvPatoColors.Cyan.copy(alpha = 0.75f)
                    else -> TvPatoColors.Border
                },
                shape = RoundedCornerShape(16.dp),
            )
            .onFocusChanged { focused = it.isFocused }
            .focusable()
            .clickable(onClick = onClick),
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .aspectRatio(16f / 10f)
                .background(Color(0xFF070B14))
                .padding(12.dp),
            contentAlignment = Alignment.Center,
        ) {
            if (!channel.logo.isNullOrBlank()) {
                AsyncImage(
                    model = channel.logo,
                    contentDescription = channel.name,
                    contentScale = ContentScale.Fit,
                    modifier = Modifier.fillMaxSize(0.76f),
                )
            } else {
                Icon(
                    imageVector = if (channel.isRadio) Icons.Default.Radio else Icons.Default.LiveTv,
                    contentDescription = null,
                    tint = TvPatoColors.Cyan.copy(alpha = 0.75f),
                    modifier = Modifier.size(34.dp),
                )
            }

            Box(
                modifier = Modifier
                    .align(Alignment.TopStart)
                    .clip(RoundedCornerShape(50))
                    .background(Color.Black.copy(alpha = 0.72f))
                    .padding(horizontal = 6.dp, vertical = 2.dp),
            ) {
                Text("EN VIVO", color = TvPatoColors.RedLive, fontSize = 8.sp, fontWeight = FontWeight.ExtraBold)
            }

            IconButton(
                onClick = onToggleFavorite,
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .size(28.dp),
            ) {
                Icon(
                    imageVector = if (isFavorite) Icons.Default.Favorite else Icons.Default.FavoriteBorder,
                    contentDescription = "Favorito",
                    tint = if (isFavorite) TvPatoColors.Cyan else TvPatoColors.TextSecondary,
                    modifier = Modifier.size(16.dp),
                )
            }
        }

        Column(modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp)) {
            Text(
                text = channel.name,
                color = Color.White,
                fontSize = 13.sp,
                fontWeight = FontWeight.Bold,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                text = epg?.current?.title ?: channel.group,
                color = if (epg?.current != null) TvPatoColors.Cyan else TvPatoColors.TextSecondary,
                fontSize = 11.sp,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

@Composable
private fun ParentalPinDialog(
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
                colors = ButtonDefaults.buttonColors(containerColor = TvPatoColors.Cyan, contentColor = TvPatoColors.BgPrimary),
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
