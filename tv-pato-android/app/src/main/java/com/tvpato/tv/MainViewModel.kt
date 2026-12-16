package com.tvpato.tv

import android.app.Application
import android.content.Context
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.tvpato.tv.data.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class MainUiState(
    val showSplash: Boolean = true,
    val selectedDevice: DeviceProfile? = null,
    val showDevicePicker: Boolean = false,
    val tvLayoutStyle: TvLayoutStyle = TvLayoutStyle.GUIDE_3COL,
    val activeSection: AppSection = AppSection.LIVE,
    val movies: List<MovieItem> = emptyList(),
    val selectedMovieGenreId: Int? = null,
    val movieSearchQuery: String = "",
    val moviesLoading: Boolean = false,
    val moviesError: String? = null,
    val selectedMovie: MovieItem? = null,
    val movieDetailLoading: Boolean = false,
    val user: AuthUser? = null,
    val authLoading: Boolean = false,
    val authError: String? = null,
    val region: RegionTab = RegionTab.FEATURED,
    val channels: List<Channel> = emptyList(),
    val categories: List<CategorySummary> = emptyList(),
    val selectedCategory: String = "Todos",
    val searchQuery: String = "",
    val onlyVerified: Boolean = true,
    val favoriteIds: Set<String> = emptySet(),
    val activeChannel: Channel? = null,
    val isFullscreen: Boolean = false,
    val loadingCatalog: Boolean = false,
    val catalogError: String? = null,
    val sourceLabel: String = "Catálogo TV Pato",
    val epg: Map<String, ChannelEpg> = emptyMap(),
    val adultUnlocked: Boolean = false,
    val showPinDialog: Boolean = false,
    val pendingCategory: String? = null,
    val availableUpdate: AppUpdateInfo? = null,
    val remoteVersionName: String? = null,
    val versionChecked: Boolean = false,
    val updateDownloading: Boolean = false,
    val updateProgress: Float = 0f,
    val updateStatusMessage: String? = null,
) {
    val installedVersionName: String
        get() = BuildConfig.VERSION_NAME
    val installedVersionCode: Int
        get() = BuildConfig.VERSION_CODE
    val isUpToDate: Boolean
        get() = versionChecked && availableUpdate == null
    val filteredChannels: List<Channel>
        get() {
            val base = if (onlyVerified) {
                val verified = channels.filter { it.verified }
                if (verified.isNotEmpty()) verified else channels
            } else {
                channels
            }
            val q = searchQuery.trim().lowercase()
            return base.filter { ch ->
                if (!adultUnlocked && ParentalControl.isAdultChannel(ch)) return@filter false
                if (selectedCategory == "Favoritos" && !favoriteIds.contains(ch.id)) return@filter false
                if (selectedCategory != "Todos" && selectedCategory != "Favoritos" && ch.group != selectedCategory) {
                    return@filter false
                }
                if (q.isNotEmpty()) {
                    ch.name.lowercase().contains(q) ||
                        ch.group.lowercase().contains(q) ||
                        (ch.country?.lowercase()?.contains(q) == true)
                } else {
                    true
                }
            }
        }

    fun getEpgFor(channel: Channel?): ChannelEpg? {
        val key = channel?.tvgId?.lowercase() ?: return null
        return epg[key]
    }
}

class MainViewModel(application: Application) : AndroidViewModel(application) {
    val api = TvPatoApi()
    private val prefs = application.getSharedPreferences("tv_pato_native_prefs", Context.MODE_PRIVATE)

    private val _uiState = MutableStateFlow(loadInitialState())
    val uiState: StateFlow<MainUiState> = _uiState.asStateFlow()

    init {
        checkForAppUpdate()
        if (_uiState.value.user != null) {
            loadRegion(_uiState.value.region)
            loadEpg()
        }
    }

    fun checkForAppUpdate() {
        viewModelScope.launch {
            val remote = api.fetchAppVersion()
            if (remote == null) {
                _uiState.update { it.copy(versionChecked = false) }
                return@launch
            }
            val hasNewer = remote.versionCode > BuildConfig.VERSION_CODE
            _uiState.update {
                it.copy(
                    versionChecked = true,
                    remoteVersionName = remote.versionName,
                    availableUpdate = if (hasNewer) remote else null,
                    updateStatusMessage = null,
                )
            }
        }
    }

    fun dismissUpdateDialog() {
        val update = _uiState.value.availableUpdate
        if (update?.forceUpdate == true || _uiState.value.updateDownloading) return
        _uiState.update { it.copy(availableUpdate = null, updateStatusMessage = null) }
    }

    fun startInAppUpdate() {
        val update = _uiState.value.availableUpdate ?: return
        if (_uiState.value.updateDownloading) return
        viewModelScope.launch {
            _uiState.update {
                it.copy(
                    updateDownloading = true,
                    updateProgress = 0f,
                    updateStatusMessage = "Descargando actualización v${update.versionName}...",
                )
            }
            val appCtx = getApplication<Application>()
            ApkUpdater.downloadApk(appCtx, update.apkUrl) { progress ->
                _uiState.update { it.copy(updateProgress = progress) }
            }.onSuccess { apkFile ->
                val launched = ApkUpdater.launchInstaller(appCtx, apkFile)
                _uiState.update {
                    it.copy(
                        updateDownloading = false,
                        updateProgress = 1f,
                        updateStatusMessage = if (launched) {
                            "Descarga lista. Tocá «Instalar» en la ventana del sistema."
                        } else {
                            "Habilitá «Instalar apps desconocidas» para TV Pato y volvé a tocar Actualizar."
                        },
                    )
                }
            }.onFailure { err ->
                _uiState.update {
                    it.copy(
                        updateDownloading = false,
                        updateStatusMessage = err.message ?: "Error al descargar la actualización",
                    )
                }
            }
        }
    }

    private fun loadInitialState(): MainUiState {
        val savedUser = prefs.getString("user_username", null)?.let { uname ->
            AuthUser(
                id = prefs.getString("user_id", uname) ?: uname,
                username = uname,
                displayName = prefs.getString("user_display", uname) ?: uname,
            )
        }
        val favs = prefs.getStringSet("favorite_ids", emptySet()) ?: emptySet()
        val savedDevice = prefs.getString("device_profile", null)?.let { key ->
            DeviceProfile.entries.firstOrNull { it.key == key }
        }
        val savedTvStyle = prefs.getString("tv_layout_style", null)?.let { key ->
            TvLayoutStyle.entries.firstOrNull { it.key == key }
        } ?: TvLayoutStyle.GUIDE_3COL
        return MainUiState(
            selectedDevice = savedDevice,
            showDevicePicker = savedDevice == null,
            tvLayoutStyle = savedTvStyle,
            user = savedUser,
            favoriteIds = favs,
        )
    }

    fun selectDevice(profile: DeviceProfile) {
        prefs.edit().putString("device_profile", profile.key).apply()
        _uiState.update { it.copy(selectedDevice = profile, showDevicePicker = false) }
    }

    fun openDevicePicker() {
        _uiState.update { it.copy(showDevicePicker = true) }
    }

    fun setTvLayoutStyle(style: TvLayoutStyle) {
        prefs.edit().putString("tv_layout_style", style.key).apply()
        _uiState.update { it.copy(tvLayoutStyle = style) }
    }

    fun openMoviesSection() {
        _uiState.update { it.copy(activeSection = AppSection.MOVIES) }
        if (_uiState.value.movies.isEmpty() && !_uiState.value.moviesLoading) {
            loadMovies()
        }
    }

    fun openLiveSection() {
        _uiState.update { it.copy(activeSection = AppSection.LIVE, selectedMovie = null) }
    }

    fun selectMovieGenre(genreId: Int?) {
        _uiState.update { it.copy(selectedMovieGenreId = genreId, movieSearchQuery = "") }
        loadMovies(genreId = genreId, query = "")
    }

    fun setMovieSearchQuery(query: String) {
        _uiState.update { it.copy(movieSearchQuery = query) }
        loadMovies(genreId = _uiState.value.selectedMovieGenreId, query = query)
    }

    fun loadMovies(
        genreId: Int? = _uiState.value.selectedMovieGenreId,
        query: String = _uiState.value.movieSearchQuery,
    ) {
        viewModelScope.launch {
            _uiState.update { it.copy(moviesLoading = true, moviesError = null) }
            api.fetchMovies(genreId = genreId, query = query)
                .onSuccess { list ->
                    _uiState.update { it.copy(movies = list, moviesLoading = false, moviesError = null) }
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(
                            moviesLoading = false,
                            moviesError = err.message ?: "No se pudo cargar la cartelera TMDB",
                        )
                    }
                }
        }
    }

    fun openMovieDetail(movie: MovieItem) {
        _uiState.update { it.copy(selectedMovie = movie, movieDetailLoading = true) }
        viewModelScope.launch {
            val full = api.fetchMovieDetail(movie)
            _uiState.update { state ->
                if (state.selectedMovie?.id == movie.id) {
                    state.copy(selectedMovie = full, movieDetailLoading = false)
                } else {
                    state
                }
            }
        }
    }

    fun closeMovieDetail() {
        _uiState.update { it.copy(selectedMovie = null, movieDetailLoading = false) }
    }

    fun dismissSplash() {
        _uiState.update { it.copy(showSplash = false) }
    }

    fun login(username: String, password: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(authLoading = true, authError = null) }
            api.login(username, password)
                .onSuccess { user ->
                    saveUser(user)
                    _uiState.update { it.copy(user = user, authLoading = false, authError = null) }
                    loadRegion(_uiState.value.region)
                    loadEpg()
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(authLoading = false, authError = err.message ?: "Error al iniciar sesión")
                    }
                }
        }
    }

    fun register(username: String, password: String, displayName: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(authLoading = true, authError = null) }
            api.register(username, password, displayName)
                .onSuccess { user ->
                    saveUser(user)
                    _uiState.update { it.copy(user = user, authLoading = false, authError = null) }
                    loadRegion(_uiState.value.region)
                    loadEpg()
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(authLoading = false, authError = err.message ?: "No se pudo registrar")
                    }
                }
        }
    }

    fun loginWithPin(pin: String): Boolean {
        if (pin.trim() != ParentalControl.PIN) {
            _uiState.update { it.copy(authError = "Código incorrecto") }
            return false
        }
        val localUser = AuthUser(
            id = "local_pin",
            username = "tvpato",
            displayName = "TV Pato",
        )
        saveUser(localUser)
        _uiState.update { it.copy(user = localUser, authLoading = false, authError = null) }
        loadRegion(_uiState.value.region)
        loadEpg()
        return true
    }

    fun logout() {
        prefs.edit().remove("user_id").remove("user_username").remove("user_display").apply()
        _uiState.update {
            it.copy(
                user = null,
                activeChannel = null,
                isFullscreen = false,
                adultUnlocked = false,
            )
        }
    }

    private fun saveUser(user: AuthUser) {
        prefs.edit()
            .putString("user_id", user.id)
            .putString("user_username", user.username)
            .putString("user_display", user.displayName)
            .apply()
    }

    fun selectRegion(region: RegionTab) {
        _uiState.update {
            it.copy(
                activeSection = AppSection.LIVE,
                selectedMovie = null,
                region = region,
                selectedCategory = "Todos",
                searchQuery = "",
            )
        }
        loadRegion(region)
    }

    fun refreshCatalog() {
        loadRegion(_uiState.value.region)
    }

    private fun loadRegion(region: RegionTab) {
        viewModelScope.launch {
            _uiState.update { it.copy(loadingCatalog = true, catalogError = null) }
            api.fetchCatalog(region)
                .onSuccess { res ->
                    _uiState.update { state ->
                        val safeFirst = res.channels.firstOrNull { !ParentalControl.isAdultChannel(it) }
                            ?: res.channels.firstOrNull()
                        state.copy(
                            channels = res.channels,
                            categories = res.categories,
                            sourceLabel = res.source,
                            loadingCatalog = false,
                            catalogError = null,
                            activeChannel = state.activeChannel ?: safeFirst,
                        )
                    }
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(
                            loadingCatalog = false,
                            catalogError = err.message ?: "No se pudo cargar el catálogo",
                        )
                    }
                }
        }
    }

    private fun loadEpg() {
        viewModelScope.launch {
            val map = api.fetchEpg()
            if (map.isNotEmpty()) {
                _uiState.update { it.copy(epg = map) }
            }
        }
    }

    fun selectCategory(category: String) {
        if (ParentalControl.isAdultCategory(category) && !_uiState.value.adultUnlocked) {
            _uiState.update { it.copy(showPinDialog = true, pendingCategory = category) }
            return
        }
        _uiState.update { it.copy(selectedCategory = category) }
    }

    fun verifyPin(pin: String): Boolean {
        if (pin != ParentalControl.PIN) return false
        _uiState.update { state ->
            state.copy(
                adultUnlocked = true,
                showPinDialog = false,
                selectedCategory = state.pendingCategory ?: state.selectedCategory,
                pendingCategory = null,
            )
        }
        return true
    }

    fun dismissPinDialog() {
        _uiState.update { it.copy(showPinDialog = false, pendingCategory = null) }
    }

    fun lockAdult() {
        _uiState.update { state ->
            val safeCategory = if (ParentalControl.isAdultCategory(state.selectedCategory)) "Todos" else state.selectedCategory
            val safeChannel = if (state.activeChannel != null && ParentalControl.isAdultChannel(state.activeChannel)) {
                state.channels.firstOrNull { !ParentalControl.isAdultChannel(it) }
            } else {
                state.activeChannel
            }
            state.copy(adultUnlocked = false, selectedCategory = safeCategory, activeChannel = safeChannel)
        }
    }

    fun setSearchQuery(query: String) {
        _uiState.update { it.copy(searchQuery = query) }
    }

    fun toggleOnlyVerified() {
        _uiState.update { it.copy(onlyVerified = !it.onlyVerified) }
    }

    fun toggleFavorite(channel: Channel) {
        _uiState.update { state ->
            val updated = state.favoriteIds.toMutableSet()
            if (updated.contains(channel.id)) updated.remove(channel.id) else updated.add(channel.id)
            prefs.edit().putStringSet("favorite_ids", updated).apply()
            state.copy(favoriteIds = updated)
        }
    }

    fun playChannel(channel: Channel) {
        _uiState.update { it.copy(activeChannel = channel) }
    }

    fun playNextChannel() {
        val list = _uiState.value.filteredChannels
        if (list.isEmpty()) return
        val idx = list.indexOfFirst { it.id == _uiState.value.activeChannel?.id }
        val next = list[(idx + 1) % list.size]
        _uiState.update { it.copy(activeChannel = next) }
    }

    fun playPrevChannel() {
        val list = _uiState.value.filteredChannels
        if (list.isEmpty()) return
        val idx = list.indexOfFirst { it.id == _uiState.value.activeChannel?.id }.let { if (it < 0) 0 else it }
        val prev = list[(idx - 1 + list.size) % list.size]
        _uiState.update { it.copy(activeChannel = prev) }
    }

    fun setFullscreen(fullscreen: Boolean) {
        _uiState.update { it.copy(isFullscreen = fullscreen) }
    }
}
