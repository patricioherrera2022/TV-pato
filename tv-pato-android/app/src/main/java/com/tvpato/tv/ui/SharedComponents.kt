package com.tvpato.tv.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun rememberLiveClock(): String {
    var timeText by remember { mutableStateOf(formatCurrentTime()) }
    LaunchedEffect(Unit) {
        while (true) {
            timeText = formatCurrentTime()
            delay(20_000)
        }
    }
    return timeText
}

private fun formatCurrentTime(): String {
    val sdf = SimpleDateFormat("HH:mm", Locale.getDefault())
    return sdf.format(Date())
}

@Composable
fun ParentalPinDialog(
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
                colors = ButtonDefaults.buttonColors(
                    containerColor = TvPatoColors.Cyan,
                    contentColor = TvPatoColors.BgPrimary,
                ),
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

@Composable
fun AppUpdateDialog(
    versionName: String,
    changelog: String,
    forceUpdate: Boolean,
    downloading: Boolean,
    progress: Float,
    statusMessage: String?,
    onStartDownload: () -> Unit,
    onDismiss: () -> Unit,
) {
    AlertDialog(
        onDismissRequest = { if (!forceUpdate && !downloading) onDismiss() },
        containerColor = TvPatoColors.BgSurface,
        title = {
            Column {
                Text(
                    text = "Nueva actualización disponible",
                    color = Color.White,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 18.sp,
                )
                Text(
                    text = "TV Pato v$versionName",
                    color = TvPatoColors.Cyan,
                    fontWeight = FontWeight.Bold,
                    fontSize = 13.sp,
                )
            }
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    text = changelog,
                    color = TvPatoColors.TextPrimary,
                    fontSize = 13.sp,
                )

                if (downloading) {
                    LinearProgressIndicator(
                        progress = { progress.coerceIn(0f, 1f) },
                        color = TvPatoColors.Cyan,
                        trackColor = TvPatoColors.BgElevated,
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Text(
                        text = "${(progress * 100).toInt()}% descargado...",
                        color = TvPatoColors.Cyan,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }

                if (!statusMessage.isNullOrBlank()) {
                    Text(
                        text = statusMessage,
                        color = TvPatoColors.Gold,
                        fontSize = 12.sp,
                    )
                }
            }
        },
        confirmButton = {
            Button(
                onClick = onStartDownload,
                enabled = !downloading,
                colors = ButtonDefaults.buttonColors(
                    containerColor = TvPatoColors.Cyan,
                    contentColor = TvPatoColors.BgPrimary,
                ),
            ) {
                Text(
                    text = if (downloading) "Descargando..." else "Descargar e instalar",
                    fontWeight = FontWeight.ExtraBold,
                )
            }
        },
        dismissButton = {
            if (!forceUpdate && !downloading) {
                TextButton(onClick = onDismiss) {
                    Text("Más tarde", color = TvPatoColors.TextSecondary)
                }
            }
        },
    )
}
