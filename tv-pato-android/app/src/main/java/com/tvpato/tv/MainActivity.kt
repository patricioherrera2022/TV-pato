package com.tvpato.tv

import android.content.pm.ActivityInfo
import android.os.Bundle
import android.view.KeyEvent
import android.view.WindowManager
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.tvpato.tv.data.DeviceProfile
import com.tvpato.tv.ui.AppUpdateDialog
import com.tvpato.tv.ui.ChristmasSplashScreen
import com.tvpato.tv.ui.DevicePickerScreen
import com.tvpato.tv.ui.FireTvHomeScreen
import com.tvpato.tv.ui.LoginScreen
import com.tvpato.tv.ui.MobileHomeScreen
import com.tvpato.tv.ui.TabletHomeScreen
import com.tvpato.tv.ui.TvPatoTheme

class MainActivity : ComponentActivity() {
    private val viewModel: MainViewModel by viewModels()
    private val playPauseSignal = mutableIntStateOf(0)
    private var lastBackPressMs = 0L

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    if (viewModel.uiState.value.isFullscreen) {
                        viewModel.setFullscreen(false)
                        return
                    }
                    val now = System.currentTimeMillis()
                    if (now - lastBackPressMs < 2000) {
                        finish()
                    } else {
                        lastBackPressMs = now
                        Toast.makeText(
                            this@MainActivity,
                            "Presioná Atrás nuevamente para salir de TV Pato",
                            Toast.LENGTH_SHORT,
                        ).show()
                    }
                }
            },
        )

        setContent {
            TvPatoTheme {
                val state by viewModel.uiState.collectAsState()

                LaunchedEffect(state.isFullscreen, state.selectedDevice) {
                    applySystemBarsAndOrientation(
                        fullscreen = state.isFullscreen,
                        device = state.selectedDevice,
                    )
                }

                when {
                    state.showSplash -> {
                        ChristmasSplashScreen(
                            installedVersion = state.installedVersionName,
                            versionChecked = state.versionChecked,
                            hasUpdate = state.availableUpdate != null,
                            remoteVersion = state.remoteVersionName,
                            onFinished = viewModel::dismissSplash,
                        )
                    }
                    state.showDevicePicker || state.selectedDevice == null -> {
                        DevicePickerScreen(
                            currentDevice = state.selectedDevice,
                            installedVersion = state.installedVersionName,
                            versionChecked = state.versionChecked,
                            hasUpdate = state.availableUpdate != null,
                            remoteVersion = state.remoteVersionName,
                            onSelectDevice = viewModel::selectDevice,
                        )
                    }
                    state.user == null -> {
                        LoginScreen(
                            error = state.authError,
                            installedVersion = state.installedVersionName,
                            versionChecked = state.versionChecked,
                            hasUpdate = state.availableUpdate != null,
                            remoteVersion = state.remoteVersionName,
                            onSubmitPin = viewModel::loginWithPin,
                        )
                    }
                    else -> {
                        when (state.selectedDevice) {
                            DeviceProfile.FIRE_TV -> FireTvHomeScreen(
                                state = state,
                                viewModel = viewModel,
                                playPauseToggleSignal = playPauseSignal.intValue,
                            )
                            DeviceProfile.TABLET -> TabletHomeScreen(
                                state = state,
                                viewModel = viewModel,
                                playPauseToggleSignal = playPauseSignal.intValue,
                            )
                            DeviceProfile.MOBILE, null -> MobileHomeScreen(
                                state = state,
                                viewModel = viewModel,
                                playPauseToggleSignal = playPauseSignal.intValue,
                            )
                        }
                    }
                }

                // In-App OTA Update Dialog (shows over Home/Login once splash finishes)
                val update = state.availableUpdate
                if (!state.showSplash && update != null) {
                    AppUpdateDialog(
                        versionName = update.versionName,
                        changelog = update.changelog,
                        forceUpdate = update.forceUpdate,
                        downloading = state.updateDownloading,
                        progress = state.updateProgress,
                        statusMessage = state.updateStatusMessage,
                        onStartDownload = viewModel::startInAppUpdate,
                        onDismiss = viewModel::dismissUpdateDialog,
                    )
                }
            }
        }
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        when (keyCode) {
            KeyEvent.KEYCODE_MENU -> {
                // Fire TV Menu button always opens Device Picker so user can never get stuck!
                viewModel.setFullscreen(false)
                viewModel.openDevicePicker()
                return true
            }
            KeyEvent.KEYCODE_CHANNEL_UP,
            KeyEvent.KEYCODE_PAGE_UP,
            KeyEvent.KEYCODE_MEDIA_NEXT -> {
                viewModel.playNextChannel()
                return true
            }
            KeyEvent.KEYCODE_CHANNEL_DOWN,
            KeyEvent.KEYCODE_PAGE_DOWN,
            KeyEvent.KEYCODE_MEDIA_PREVIOUS -> {
                viewModel.playPrevChannel()
                return true
            }
            KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE,
            KeyEvent.KEYCODE_MEDIA_PLAY,
            KeyEvent.KEYCODE_MEDIA_PAUSE -> {
                playPauseSignal.intValue += 1
                return true
            }
        }
        return super.onKeyDown(keyCode, event)
    }

    private fun applySystemBarsAndOrientation(fullscreen: Boolean, device: DeviceProfile?) {
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        if (fullscreen || device == DeviceProfile.FIRE_TV) {
            controller.systemBarsBehavior =
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            controller.hide(WindowInsetsCompat.Type.systemBars())
            requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
        } else {
            controller.show(WindowInsetsCompat.Type.systemBars())
            requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
        }
    }
}
