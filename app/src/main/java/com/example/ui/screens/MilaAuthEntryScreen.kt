package com.example.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.PhoneAndroid
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Snackbar
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.auth.GoogleSignInButton
import com.example.auth.SupabaseAuthClient
import com.example.auth.SupabaseAuthValidator
import com.example.auth.SupabaseTalentClient
import com.example.ui.components.AuthPrivacyPolicyFooter
import com.example.ui.components.GoldFilledButton
import com.example.ui.theme.MilaChampagneGold
import com.example.ui.theme.MilaCharcoalBorder
import com.example.ui.theme.MilaCharcoalDeep
import com.example.ui.theme.MilaCharcoalElevated
import com.example.ui.theme.MilaCharcoalSurface
import com.example.ui.theme.MilaEmerald
import com.example.ui.theme.MilaGoldMuted
import com.example.ui.theme.MilaGoldSubtle
import com.example.ui.theme.MilaIvory
import com.example.ui.theme.MilaIvoryMuted
import com.example.ui.theme.MilaTerracotta
import com.example.ui.theme.MilaWarmStone
import kotlinx.coroutines.launch

@Composable
fun MilaAuthEntryScreen(
    supabaseAuthClient: SupabaseAuthClient,
    @Suppress("UNUSED_PARAMETER") supabaseTalentClient: SupabaseTalentClient,
    onGoogleIdToken: (idToken: String, displayName: String?, email: String?) -> Unit = { _, _, _ -> },
    externalAuthError: String? = null,
    isOAuthCompleting: Boolean = false,
    onClearExternalAuthError: () -> Unit = {}
) {
    val context = LocalContext.current
    val savedPending = remember(supabaseAuthClient) { supabaseAuthClient.loadPendingGoogleProfile() }
    var nameInput by rememberSaveable { mutableStateOf(savedPending?.first.orEmpty()) }
    var mobileInput by rememberSaveable {
        mutableStateOf(savedPending?.second?.removePrefix("+91").orEmpty())
    }
    var isStartingGoogleOAuth by remember { mutableStateOf(false) }
    var inlineError by remember { mutableStateOf<String?>(null) }

    val displayedError = inlineError ?: externalAuthError
    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()

    val isMobileValid = remember(mobileInput) {
        SupabaseAuthValidator.validateStrict10DigitMobile(mobileInput) != null
    }

    fun validateAndStorePendingGoogleProfile(): Boolean {
        val cleanName = SupabaseAuthValidator.validateFullName(nameInput)
        if (cleanName == null) {
            inlineError = "Please enter your full name (minimum 2 letters) before continuing with Google."
            return false
        }
        val normalizedPhone = SupabaseAuthValidator.validateStrict10DigitMobile(mobileInput)
        if (normalizedPhone == null) {
            inlineError = "Please enter a valid 10-digit mobile number (starting with 6–9) to log in."
            return false
        }
        inlineError = null
        onClearExternalAuthError()
        supabaseAuthClient.savePendingGoogleProfile(cleanName, normalizedPhone)
        return true
    }

    MilaAuthBackdropScaffold(snackbarHostState = snackbarHostState) {
        MilaAuthBrandHeader()

        Spacer(modifier = Modifier.height(24.dp))

        Card(
            colors = CardDefaults.cardColors(containerColor = MilaCharcoalSurface.copy(alpha = 0.96f)),
            border = BorderStroke(1.dp, MilaGoldSubtle),
            shape = MaterialTheme.shapes.large,
            modifier = Modifier
                .fillMaxWidth()
                .widthIn(max = 440.dp)
        ) {
            Column(
                modifier = Modifier.padding(22.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(
                        imageVector = Icons.Rounded.VerifiedUser,
                        contentDescription = null,
                        tint = MilaChampagneGold,
                        modifier = Modifier.size(18.dp)
                    )
                    Text(
                        text = "MEMBER SIGN IN",
                        style = MaterialTheme.typography.labelMedium.copy(
                            color = MilaChampagneGold,
                            letterSpacing = 1.6.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                    )
                }

                Text(
                    text = "Continue with Google",
                    style = MaterialTheme.typography.headlineSmall.copy(color = MilaIvory)
                )

                Text(
                    text = "Enter your full name and valid 10-digit mobile number below, then sign in with your Google account.",
                    style = MaterialTheme.typography.bodySmall.copy(color = MilaIvoryMuted)
                )

                OutlinedTextField(
                    value = nameInput,
                    onValueChange = { input ->
                        if (input.length <= 80) {
                            nameInput = input
                            inlineError = null
                        }
                    },
                    label = { Text("Full Name *", color = MilaWarmStone) },
                    placeholder = { Text("e.g., Rahul Sharma", color = MilaWarmStone) },
                    leadingIcon = {
                        Icon(
                            imageVector = Icons.Rounded.Person,
                            contentDescription = null,
                            tint = MilaChampagneGold
                        )
                    },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words),
                    colors = milaFieldColors(),
                    shape = MaterialTheme.shapes.small,
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("google_login_full_name_input")
                )

                OutlinedTextField(
                    value = mobileInput,
                    onValueChange = { input ->
                        val digitsOnly = input.filter { it.isDigit() }.take(10)
                        mobileInput = digitsOnly
                        inlineError = null
                    },
                    label = { Text("10-Digit Mobile Number *", color = MilaWarmStone) },
                    placeholder = { Text("98200 00000", color = MilaWarmStone) },
                    leadingIcon = {
                        Icon(
                            imageVector = Icons.Rounded.PhoneAndroid,
                            contentDescription = null,
                            tint = MilaChampagneGold
                        )
                    },
                    prefix = {
                        Text(
                            text = "+91 ",
                            color = MilaChampagneGold,
                            fontWeight = FontWeight.SemiBold
                        )
                    },
                    trailingIcon = {
                        if (isMobileValid) {
                            Icon(
                                imageVector = Icons.Rounded.CheckCircle,
                                contentDescription = "Valid 10-digit mobile number",
                                tint = MilaEmerald
                            )
                        }
                    },
                    supportingText = {
                        val count = mobileInput.length
                        val helperText = when {
                            isMobileValid -> "Valid 10-digit mobile number"
                            count == 10 -> "Enter a real mobile number starting with 6–9"
                            else -> "$count / 10 digits required"
                        }
                        Text(
                            text = helperText,
                            style = MaterialTheme.typography.labelSmall.copy(
                                color = when {
                                    isMobileValid -> MilaEmerald
                                    count == 10 -> MilaTerracotta
                                    else -> MilaWarmStone
                                }
                            )
                        )
                    },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    colors = milaFieldColors(),
                    shape = MaterialTheme.shapes.small,
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("google_login_mobile_number_input")
                )

                displayedError?.let { errMsg ->
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFF2B1715)),
                        border = BorderStroke(1.dp, MilaTerracotta),
                        shape = MaterialTheme.shapes.small,
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("auth_inline_error_banner")
                    ) {
                        Text(
                            text = errMsg,
                            style = MaterialTheme.typography.bodySmall.copy(
                                color = Color(0xFFF6B7B0),
                                lineHeight = 18.sp
                            ),
                            modifier = Modifier.padding(12.dp)
                        )
                    }
                }

                GoogleSignInButton(
                    label = if (isOAuthCompleting) "Completing Google Sign-In..." else "Continue with Google",
                    outlined = false,
                    externalLoading = isStartingGoogleOAuth || isOAuthCompleting,
                    onBeforeClick = { validateAndStorePendingGoogleProfile() },
                    onAuthSuccess = {
                        inlineError = null
                        onClearExternalAuthError()
                    },
                    onAuthError = { msg -> inlineError = msg },
                    onIdTokenReceived = onGoogleIdToken,
                    preferFallbackOAuth = supabaseAuthClient.isConfigured(),
                    onFallbackOAuth = {
                        if (!validateAndStorePendingGoogleProfile()) return@GoogleSignInButton
                        scope.launch {
                            inlineError = null
                            onClearExternalAuthError()
                            isStartingGoogleOAuth = true
                            val res = supabaseAuthClient.startGoogleOAuthUrl()
                            isStartingGoogleOAuth = false
                            res.fold(
                                onSuccess = { authUrl ->
                                    runCatching {
                                        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(authUrl)).apply {
                                            addCategory(Intent.CATEGORY_BROWSABLE)
                                        }
                                        context.startActivity(intent)
                                    }.onFailure { launchErr ->
                                        inlineError = launchErr.localizedMessage
                                            ?: "Could not open browser for Google Sign-In."
                                    }
                                },
                                onFailure = { err ->
                                    inlineError = err.localizedMessage
                                        ?: "Could not start Google Sign-In right now. Please try again."
                                }
                            )
                        }
                    }
                )

                Text(
                    text = "Your name and 10-digit mobile number are required to activate your MILA Hospitality account.",
                    style = MaterialTheme.typography.labelSmall.copy(
                        color = MilaWarmStone,
                        textAlign = TextAlign.Center
                    ),
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        Spacer(modifier = Modifier.height(14.dp))
        AuthPrivacyPolicyFooter(
            modifier = Modifier.widthIn(max = 440.dp)
        )
    }
}

/**
 * Full-screen mandatory gate shown whenever an authenticated Google account does not yet have
 * a valid Full Name and valid 10-digit Mobile Number on file. Cannot be skipped or dismissed.
 */
@Composable
fun CompulsoryGoogleProfileScreen(
    initialName: String,
    userEmail: String,
    isSaving: Boolean,
    errorMessage: String?,
    onSave: (fullName: String, normalizedMobile: String) -> Unit,
    onSignOut: () -> Unit
) {
    var nameInput by rememberSaveable(initialName) { mutableStateOf(initialName) }
    var mobileInput by rememberSaveable { mutableStateOf("") }
    var localError by remember { mutableStateOf<String?>(null) }

    val displayedError = localError ?: errorMessage
    val isMobileValid = remember(mobileInput) {
        SupabaseAuthValidator.validateStrict10DigitMobile(mobileInput) != null
    }

    MilaAuthBackdropScaffold {
        MilaAuthBrandHeader()

        Spacer(modifier = Modifier.height(24.dp))

        Card(
            colors = CardDefaults.cardColors(containerColor = MilaCharcoalSurface.copy(alpha = 0.96f)),
            border = BorderStroke(1.dp, MilaGoldSubtle),
            shape = MaterialTheme.shapes.large,
            modifier = Modifier
                .fillMaxWidth()
                .widthIn(max = 440.dp)
        ) {
            Column(
                modifier = Modifier.padding(22.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(
                        imageVector = Icons.Rounded.PhoneAndroid,
                        contentDescription = null,
                        tint = MilaChampagneGold,
                        modifier = Modifier.size(18.dp)
                    )
                    Text(
                        text = "REQUIRED TO CONTINUE",
                        style = MaterialTheme.typography.labelMedium.copy(
                            color = MilaChampagneGold,
                            letterSpacing = 1.6.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                    )
                }

                Text(
                    text = "Complete Your Details",
                    style = MaterialTheme.typography.headlineSmall.copy(color = MilaIvory)
                )

                Text(
                    text = "Please provide your full name and a valid 10-digit mobile number to enter the MILA Hospitality app.",
                    style = MaterialTheme.typography.bodySmall.copy(color = MilaIvoryMuted)
                )

                if (userEmail.isNotBlank()) {
                    Text(
                        text = "Google Account: $userEmail",
                        style = MaterialTheme.typography.labelSmall.copy(color = MilaChampagneGold)
                    )
                }

                OutlinedTextField(
                    value = nameInput,
                    onValueChange = { input ->
                        if (input.length <= 80) {
                            nameInput = input
                            localError = null
                        }
                    },
                    label = { Text("Full Name *", color = MilaWarmStone) },
                    placeholder = { Text("e.g., Rahul Sharma", color = MilaWarmStone) },
                    leadingIcon = {
                        Icon(
                            imageVector = Icons.Rounded.Person,
                            contentDescription = null,
                            tint = MilaChampagneGold
                        )
                    },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words),
                    colors = milaFieldColors(),
                    shape = MaterialTheme.shapes.small,
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("google_mobile_prompt_name")
                )

                OutlinedTextField(
                    value = mobileInput,
                    onValueChange = { input ->
                        mobileInput = input.filter { it.isDigit() }.take(10)
                        localError = null
                    },
                    label = { Text("10-Digit Mobile Number *", color = MilaWarmStone) },
                    placeholder = { Text("98200 00000", color = MilaWarmStone) },
                    leadingIcon = {
                        Icon(
                            imageVector = Icons.Rounded.PhoneAndroid,
                            contentDescription = null,
                            tint = MilaChampagneGold
                        )
                    },
                    prefix = {
                        Text(
                            text = "+91 ",
                            color = MilaChampagneGold,
                            fontWeight = FontWeight.SemiBold
                        )
                    },
                    trailingIcon = {
                        if (isMobileValid) {
                            Icon(
                                imageVector = Icons.Rounded.CheckCircle,
                                contentDescription = "Valid 10-digit mobile number",
                                tint = MilaEmerald
                            )
                        }
                    },
                    supportingText = {
                        val count = mobileInput.length
                        val helperText = when {
                            isMobileValid -> "Valid 10-digit mobile number"
                            count == 10 -> "Enter a real mobile number starting with 6–9"
                            else -> "$count / 10 digits required"
                        }
                        Text(
                            text = helperText,
                            style = MaterialTheme.typography.labelSmall.copy(
                                color = when {
                                    isMobileValid -> MilaEmerald
                                    count == 10 -> MilaTerracotta
                                    else -> MilaWarmStone
                                }
                            )
                        )
                    },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    colors = milaFieldColors(),
                    shape = MaterialTheme.shapes.small,
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("google_mobile_prompt_number")
                )

                displayedError?.let { err ->
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFF2B1715)),
                        border = BorderStroke(1.dp, MilaTerracotta),
                        shape = MaterialTheme.shapes.small,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = err,
                            style = MaterialTheme.typography.bodySmall.copy(color = Color(0xFFF6B7B0)),
                            modifier = Modifier.padding(12.dp)
                        )
                    }
                }

                GoldFilledButton(
                    text = if (isSaving) "Saving Details..." else "Save & Enter MILA App",
                    enabled = !isSaving,
                    testTag = "google_mobile_prompt_save_button",
                    modifier = Modifier.fillMaxWidth(),
                    onClick = {
                        val cleanName = SupabaseAuthValidator.validateFullName(nameInput)
                        if (cleanName == null) {
                            localError = "Please enter your full name (minimum 2 letters)."
                            return@GoldFilledButton
                        }
                        val normalized = SupabaseAuthValidator.validateStrict10DigitMobile(mobileInput)
                        if (normalized == null) {
                            localError = "Please enter a valid 10-digit mobile number (starting with 6–9)."
                            return@GoldFilledButton
                        }
                        localError = null
                        onSave(cleanName, normalized)
                    }
                )

                TextButton(
                    onClick = onSignOut,
                    enabled = !isSaving,
                    modifier = Modifier
                        .align(Alignment.CenterHorizontally)
                        .minimumInteractiveComponentSize()
                        .testTag("google_mobile_prompt_signout_button")
                ) {
                    Text("Use Different Google Account", color = MilaIvoryMuted)
                }
            }
        }

        Spacer(modifier = Modifier.height(14.dp))
        AuthPrivacyPolicyFooter(
            modifier = Modifier.widthIn(max = 440.dp)
        )
    }
}

@Composable
private fun MilaAuthBackdropScaffold(
    snackbarHostState: SnackbarHostState = remember { SnackbarHostState() },
    content: @Composable () -> Unit
) {
    Scaffold(
        containerColor = MilaCharcoalDeep,
        snackbarHost = {
            SnackbarHost(hostState = snackbarHostState) { data ->
                Snackbar(
                    snackbarData = data,
                    containerColor = MilaCharcoalElevated,
                    contentColor = MilaIvory,
                    actionColor = MilaChampagneGold
                )
            }
        }
    ) { innerPadding ->
        Box(modifier = Modifier.fillMaxSize()) {
            Image(
                painter = painterResource(id = R.drawable.img_hero_hotel_1795637232836),
                contentDescription = null,
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize()
            )
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(
                        Brush.verticalGradient(
                            0.0f to Color(0xD40D0C0A),
                            0.35f to Color(0xBD11100D),
                            0.72f to Color(0xE8100F0C),
                            1.0f to Color(0xFA0C0B09)
                        )
                    )
            )
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(
                        Brush.radialGradient(
                            colors = listOf(
                                Color(0x28D6BD96),
                                Color.Transparent
                            ),
                            radius = 900f
                        )
                    )
            )
            BoxWithConstraints(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(bottom = innerPadding.calculateBottomPadding())
                    .statusBarsPadding()
                    .navigationBarsPadding()
                    .imePadding()
            ) {
                val viewportMinHeight = maxHeight
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .verticalScroll(rememberScrollState())
                        .heightIn(min = viewportMinHeight)
                        .padding(horizontal = 20.dp, vertical = 24.dp),
                    verticalArrangement = Arrangement.Center,
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    content()
                }
            }
        }
    }
}

@Composable
private fun MilaAuthBrandHeader() {
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier
            .fillMaxWidth()
            .widthIn(max = 440.dp)
    ) {
        Image(
            painter = painterResource(id = R.drawable.ic_launcher_crest_1795637231719),
            contentDescription = "MILA Hospitality Crest",
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .size(72.dp)
                .clip(MaterialTheme.shapes.medium)
                .border(1.25.dp, MilaChampagneGold, MaterialTheme.shapes.medium)
                .testTag("auth_brand_crest_container")
        )

        Spacer(modifier = Modifier.height(14.dp))

        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.Center,
            modifier = Modifier.fillMaxWidth()
        ) {
            HorizontalDivider(
                color = MilaGoldMuted,
                thickness = 0.75.dp,
                modifier = Modifier.width(34.dp)
            )
            Spacer(modifier = Modifier.width(10.dp))
            Text(
                text = "MILA HOSPITALITY",
                style = MaterialTheme.typography.labelMedium.copy(
                    color = MilaChampagneGold,
                    letterSpacing = 3.sp,
                    fontWeight = FontWeight.SemiBold
                )
            )
            Spacer(modifier = Modifier.width(10.dp))
            HorizontalDivider(
                color = MilaGoldMuted,
                thickness = 0.75.dp,
                modifier = Modifier.width(34.dp)
            )
        }

        Spacer(modifier = Modifier.height(10.dp))

        Text(
            text = "Your Partner in\nHospitality Growth",
            style = MaterialTheme.typography.headlineLarge.copy(
                color = MilaIvory,
                textAlign = TextAlign.Center,
                lineHeight = 36.sp
            ),
            textAlign = TextAlign.Center
        )

        Spacer(modifier = Modifier.height(8.dp))

        Text(
            text = "Concept to Launch  •  SOP Systems  •  Hospitality Hiring",
            style = MaterialTheme.typography.bodySmall.copy(
                color = MilaIvoryMuted,
                letterSpacing = 0.4.sp,
                textAlign = TextAlign.Center
            ),
            textAlign = TextAlign.Center,
            modifier = Modifier.padding(horizontal = 8.dp)
        )
    }
}

@Composable
private fun milaFieldColors() = OutlinedTextFieldDefaults.colors(
    focusedBorderColor = MilaChampagneGold,
    unfocusedBorderColor = MilaCharcoalBorder,
    focusedContainerColor = MilaCharcoalDeep,
    unfocusedContainerColor = MilaCharcoalDeep,
    focusedTextColor = MilaIvory,
    unfocusedTextColor = MilaIvory
)
