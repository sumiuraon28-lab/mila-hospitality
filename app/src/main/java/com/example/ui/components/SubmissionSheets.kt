package com.example.ui.components

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.Description
import androidx.compose.material.icons.rounded.ExpandLess
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.auth.CandidateValidator
import com.example.auth.PrivateCvMetadata
import com.example.auth.SupabaseCandidateSession
import com.example.auth.SupabaseSession
import com.example.auth.SupabaseTalentClient
import com.example.data.CandidateProfile
import com.example.data.ClientProfile
import com.example.data.ConsultationInquiry
import com.example.data.ConsultationServiceType
import com.example.data.HospitalityDepartment
import com.example.data.HospitalityRole
import com.example.data.JobApplication
import com.example.data.PrivateCvLocalVault
import kotlinx.coroutines.launch
import com.example.ui.theme.MilaChampagneGold
import com.example.ui.theme.MilaCharcoalBorder
import com.example.ui.theme.MilaCharcoalDeep
import com.example.ui.theme.MilaEmerald
import com.example.ui.theme.MilaGoldSubtle
import com.example.ui.theme.MilaIvory
import com.example.ui.theme.MilaIvoryMuted
import com.example.ui.theme.MilaTerracotta
import com.example.ui.theme.MilaWarmStone
import com.google.firebase.auth.FirebaseUser

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ConsultationRequestSheet(
    currentUser: FirebaseUser?,
    initialServiceType: ConsultationServiceType,
    isSubmitting: Boolean,
    onAuthSuccess: () -> Unit,
    onAuthError: (String) -> Unit,
    onSubmit: (ConsultationInquiry) -> Unit,
    clientProfile: ClientProfile? = null,
    supabaseSession: SupabaseSession? = null,
    supabaseCandidateSession: SupabaseCandidateSession? = null,
    scrollable: Boolean = true
) {
    var selectedService by remember(initialServiceType) { mutableStateOf(initialServiceType) }
    var propertyName by remember(clientProfile, supabaseSession, supabaseCandidateSession) {
        mutableStateOf(
            clientProfile?.companyName?.takeIf { it.isNotBlank() }
                ?: supabaseSession?.metadata?.companyName
                    ?.takeIf { it.isNotBlank() && !it.equals("MILA Hospitality Member", ignoreCase = true) }
                ?: supabaseCandidateSession?.profile?.currentEmployer
                    ?.takeIf { it.isNotBlank() }
                    .orEmpty()
        )
    }
    var city by remember(clientProfile, supabaseSession, supabaseCandidateSession) {
        mutableStateOf(
            clientProfile?.city?.takeIf { it.isNotBlank() }
                ?: supabaseSession?.metadata?.city
                    ?.takeIf { it.isNotBlank() && !it.equals("India", ignoreCase = true) }
                ?: supabaseCandidateSession?.profile?.location
                    ?.takeIf { it.isNotBlank() }
                    .orEmpty()
        )
    }
    var scaleSummary by remember { mutableStateOf("") }
    var contactName by remember(currentUser, clientProfile, supabaseSession, supabaseCandidateSession) {
        mutableStateOf(
            clientProfile?.fullName?.takeIf { it.isNotBlank() }
                ?: supabaseSession?.metadata?.fullName
                    ?.takeIf { it.isNotBlank() && !it.equals("MILA Guest", ignoreCase = true) }
                ?: supabaseCandidateSession?.profile?.fullName?.takeIf { it.isNotBlank() }
                ?: currentUser?.displayName.orEmpty()
        )
    }
    var contactEmail by remember(currentUser, clientProfile, supabaseSession, supabaseCandidateSession) {
        mutableStateOf(
            clientProfile?.email?.takeIf { it.isNotBlank() }
                ?: supabaseSession?.email
                    ?.takeIf { it.isNotBlank() && !it.endsWith("@phone.mila.local", ignoreCase = true) }
                ?: supabaseCandidateSession?.email?.takeIf { it.isNotBlank() }
                ?: currentUser?.email.orEmpty()
        )
    }
    var contactPhone by remember(clientProfile, supabaseSession, supabaseCandidateSession) {
        mutableStateOf(
            clientProfile?.mobileNumber?.takeIf { it.isNotBlank() }
                ?: supabaseSession?.metadata?.mobileNumber?.takeIf { it.isNotBlank() }
                ?: supabaseCandidateSession?.profile?.mobileNumber.orEmpty()
        )
    }
    var briefNotes by remember { mutableStateOf("") }
    var validationError by remember { mutableStateOf<String?>(null) }

    val baseModifier = if (scrollable) {
        Modifier
            .fillMaxWidth()
            .verticalScroll(rememberScrollState())
    } else {
        Modifier.fillMaxWidth()
    }

    Column(
        modifier = baseModifier
            .padding(horizontal = 20.dp)
            .padding(bottom = 32.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = "SERVICE ENQUIRY FORM",
            style = MaterialTheme.typography.labelMedium.copy(
                color = MilaChampagneGold,
                letterSpacing = 1.6.sp
            )
        )
        Text(
            text = "Submit Your Business Requirements",
            style = MaterialTheme.typography.headlineMedium.copy(color = MilaIvory)
        )
        Text(
            text = "Choose any of the eight MILA service categories below and share your hospitality venture requirements for a partner response.",
            style = MaterialTheme.typography.bodyMedium.copy(color = MilaIvoryMuted)
        )

        if (currentUser == null && supabaseSession == null && supabaseCandidateSession == null) {
            AuthGateCard(
                title = "Sign In to Submit Your Enquiry",
                subtitle = "Sign in with Google or your MILA Client account to select your service category and submit your business requirements securely.",
                onAuthSuccess = onAuthSuccess,
                onAuthError = onAuthError
            )
        } else {
            Text(
                text = "SELECT SERVICE REQUIRED (8 CATEGORIES)",
                style = MaterialTheme.typography.labelSmall.copy(color = MilaChampagneGold)
            )
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                ConsultationServiceType.entries.forEachIndexed { index, type ->
                    val selected = selectedService == type
                    val num = (index + 1).toString().padStart(2, '0')
                    FilterChip(
                        selected = selected,
                        onClick = { selectedService = type },
                        label = { Text("$num. ${type.label}") },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = MilaChampagneGold,
                            selectedLabelColor = MaterialTheme.colorScheme.onPrimary,
                            containerColor = MilaCharcoalDeep,
                            labelColor = MilaIvoryMuted
                        ),
                        border = FilterChipDefaults.filterChipBorder(
                            enabled = true,
                            selected = selected,
                            borderColor = MilaCharcoalBorder,
                            selectedBorderColor = MilaChampagneGold
                        ),
                        modifier = Modifier.testTag("enquiry_service_${type.name}")
                    )
                }
            }

            MilaFormField(
                value = propertyName,
                onValueChange = { if (it.length <= 120) propertyName = it },
                label = "Property / Business / Venture Name *",
                placeholder = "e.g., Heritage Resort or Café Concept",
                testTag = "input_property_name"
            )
            MilaFormField(
                value = city,
                onValueChange = { if (it.length <= 80) city = it },
                label = "City / State *",
                placeholder = "e.g., Mumbai, Goa, Udaipur",
                testTag = "input_city"
            )
            MilaFormField(
                value = scaleSummary,
                onValueChange = { if (it.length <= 80) scaleSummary = it },
                label = "Project Scale (Keys, Covers, or Team Size) *",
                placeholder = "e.g., 85 Keys or 70 Covers",
                testTag = "input_scale"
            )
            HorizontalDivider(color = MilaGoldSubtle)
            MilaFormField(
                value = contactName,
                onValueChange = { if (it.length <= 100) contactName = it },
                label = "Stakeholder Name *",
                placeholder = "Full Name",
                testTag = "input_contact_name"
            )
            MilaFormField(
                value = contactEmail,
                onValueChange = { if (it.length <= 120) contactEmail = it },
                label = "Business Email *",
                placeholder = "name@company.in",
                keyboardType = KeyboardType.Email,
                testTag = "input_contact_email"
            )
            MilaFormField(
                value = contactPhone,
                onValueChange = { if (it.length <= 25) contactPhone = it },
                label = "Phone Number *",
                placeholder = "+91 98200 00000",
                keyboardType = KeyboardType.Phone,
                testTag = "input_contact_phone"
            )
            MilaFormField(
                value = briefNotes,
                onValueChange = { if (it.length <= 1000) briefNotes = it },
                label = "Business Requirements & Target Timeline *",
                placeholder = "Describe your project stage, operational goals, and launch timeline...",
                minLines = 3,
                testTag = "input_brief_notes"
            )

            validationError?.let { error ->
                Text(
                    text = error,
                    style = MaterialTheme.typography.bodySmall.copy(color = MilaTerracotta)
                )
            }

            Spacer(modifier = Modifier.height(4.dp))
            GoldFilledButton(
                text = if (isSubmitting) "Submitting Enquiry..." else "Submit Business Enquiry",
                enabled = !isSubmitting,
                testTag = "submit_mandate_button",
                modifier = Modifier.fillMaxWidth(),
                onClick = {
                    validationError = validateInquiry(
                        propertyName, city, scaleSummary, contactName, contactEmail, contactPhone, briefNotes
                    )
                    if (validationError == null) {
                        onSubmit(
                            ConsultationInquiry(
                                propertyName = propertyName.trim(),
                                city = city.trim(),
                                serviceType = selectedService.name,
                                scaleSummary = scaleSummary.trim(),
                                contactName = contactName.trim(),
                                contactEmail = contactEmail.trim(),
                                contactPhone = contactPhone.trim(),
                                briefNotes = briefNotes.trim().takeIf { it.isNotEmpty() }
                            )
                        )
                    }
                }
            )
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun JobApplicationSheet(
    role: HospitalityRole,
    currentUser: FirebaseUser?,
    isSubmitting: Boolean,
    onAuthSuccess: () -> Unit,
    onAuthError: (String) -> Unit,
    onSubmit: (JobApplication) -> Unit,
    candidateProfile: CandidateProfile? = null,
    supabaseCandidateSession: SupabaseCandidateSession? = null,
    supabaseSession: SupabaseSession? = null,
    supabaseTalentClient: SupabaseTalentClient? = null,
    onCvUploaded: ((PrivateCvMetadata) -> Unit)? = null,
    scrollable: Boolean = true
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val activeProfile = candidateProfile ?: supabaseCandidateSession?.profile
    val activeUserId = currentUser?.uid?.takeIf { it.isNotBlank() }
        ?: supabaseCandidateSession?.userId?.takeIf { it.isNotBlank() }
        ?: supabaseSession?.userId?.takeIf { it.isNotBlank() }
        ?: "candidate_local"

    var candidateName by remember(currentUser, activeProfile, supabaseSession) {
        mutableStateOf(
            activeProfile?.fullName
                ?.takeIf { it.isNotBlank() && !it.equals("MILA Guest", ignoreCase = true) }
                ?: supabaseSession?.metadata?.fullName
                    ?.takeIf { it.isNotBlank() && !it.equals("MILA Guest", ignoreCase = true) }
                ?: currentUser?.displayName.orEmpty()
        )
    }
    var candidateEmail by remember(currentUser, activeProfile, supabaseSession) {
        mutableStateOf(
            activeProfile?.email
                ?.takeIf { it.isNotBlank() && !it.endsWith("@phone.mila.local", ignoreCase = true) }
                ?: supabaseSession?.email
                    ?.takeIf { it.isNotBlank() && !it.endsWith("@phone.mila.local", ignoreCase = true) }
                ?: currentUser?.email.orEmpty()
        )
    }
    var candidatePhone by remember(activeProfile, supabaseSession) {
        mutableStateOf(
            activeProfile?.mobileNumber?.takeIf { it.isNotBlank() }
                ?: supabaseSession?.metadata?.mobileNumber.orEmpty()
        )
    }
    var yearsExpText by remember(activeProfile) {
        val yrs = activeProfile?.totalExperienceYears ?: 0L
        mutableStateOf(if (yrs > 0L) yrs.toString() else "")
    }
    var currentProperty by remember(activeProfile) {
        mutableStateOf(activeProfile?.currentEmployer.orEmpty())
    }
    var selectedDepartment by remember(activeProfile, role) {
        val fromProfile = activeProfile?.department?.takeIf { it.isNotBlank() }?.let { HospitalityDepartment.fromRaw(it) }
        val fromRole = HospitalityDepartment.entries.firstOrNull {
            it.name.equals(role.category.name, ignoreCase = true) ||
                it.label.equals(role.category.displayLabel, ignoreCase = true)
        }
        mutableStateOf(fromProfile ?: fromRole ?: HospitalityDepartment.HOSTESS)
    }
    var isCustomDepartment by remember(activeProfile, role) { mutableStateOf(false) }
    var customDepartmentRole by remember(activeProfile) {
        val savedRole = activeProfile?.currentDesignation?.trim().orEmpty()
        val isBuiltInLabel = HospitalityDepartment.entries.any { it.label.equals(savedRole, ignoreCase = true) }
        mutableStateOf(if (savedRole.isNotBlank() && !isBuiltInLabel) savedRole else "")
    }
    var coverNote by remember { mutableStateOf("") }
    var validationError by remember { mutableStateOf<String?>(null) }
    var isUploadingCv by remember { mutableStateOf(false) }
    var uploadedCvNameOverride by remember { mutableStateOf<String?>(null) }
    var showOptionalDetails by remember { mutableStateOf(false) }

    val attachedCvName = uploadedCvNameOverride ?: activeProfile?.cvFileName?.takeIf { it.isNotBlank() }

    val cvPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri == null || supabaseTalentClient == null) return@rememberLauncherForActivityResult
        scope.launch {
            isUploadingCv = true
            validationError = null
            val readResult = PrivateCvLocalVault.readPickedCv(context, uri)
            readResult.fold(
                onSuccess = { picked ->
                    val uploadResult = supabaseTalentClient.uploadOrReplacePrivateCv(
                        userId = activeUserId,
                        fileName = picked.fileName,
                        mimeType = picked.mimeType,
                        bytes = picked.bytes,
                        previousStoragePath = activeProfile?.cvStoragePath
                    )
                    uploadResult.fold(
                        onSuccess = { metadata ->
                            PrivateCvLocalVault.saveOwnerOnlyCopy(
                                context = context,
                                userId = activeUserId,
                                storagePath = metadata.storagePath,
                                bytes = picked.bytes,
                                previousStoragePath = activeProfile?.cvStoragePath
                            )
                            uploadedCvNameOverride = metadata.fileName
                            onCvUploaded?.invoke(metadata)
                        },
                        onFailure = { err ->
                            validationError = err.localizedMessage ?: "CV upload failed."
                        }
                    )
                },
                onFailure = { err ->
                    validationError = err.localizedMessage ?: "Please select a PDF, DOC, or DOCX file."
                }
            )
            isUploadingCv = false
        }
    }

    val baseModifier = if (scrollable) {
        Modifier
            .fillMaxWidth()
            .verticalScroll(rememberScrollState())
    } else {
        Modifier.fillMaxWidth()
    }

    Column(
        modifier = baseModifier
            .padding(horizontal = 20.dp)
            .padding(bottom = 32.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Surface(
            shape = MaterialTheme.shapes.small,
            color = MilaEmerald.copy(alpha = 0.16f),
            border = BorderStroke(1.dp, MilaEmerald.copy(alpha = 0.5f))
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Icon(
                    imageVector = Icons.Rounded.Bolt,
                    contentDescription = null,
                    tint = MilaChampagneGold,
                    modifier = Modifier.size(15.dp)
                )
                Text(
                    text = "15-SEC QUICK APPLY • ZERO CANDIDATE FEE",
                    style = MaterialTheme.typography.labelSmall.copy(
                        color = MilaChampagneGold,
                        letterSpacing = 1.2.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                )
            }
        }
        Text(
            text = role.title,
            style = MaterialTheme.typography.headlineSmall.copy(color = MilaIvory)
        )
        Text(
            text = "${role.location} • ${role.compensation}",
            style = MaterialTheme.typography.bodySmall.copy(color = MilaChampagneGold)
        )

        if (currentUser == null && supabaseCandidateSession == null && supabaseSession == null) {
            AuthGateCard(
                title = "Sign In to Submit Your Candidacy",
                subtitle = "MILA executive applications are linked to your verified account for real-time status tracking and private CV attachment.",
                onAuthSuccess = onAuthSuccess,
                onAuthError = onAuthError
            )
        } else {
            MilaFormField(
                value = candidateName,
                onValueChange = { if (it.length <= 100) candidateName = it },
                label = "Full Name *",
                placeholder = "Your full name",
                testTag = "apply_input_name"
            )
            MilaFormField(
                value = candidatePhone,
                onValueChange = { if (it.length <= 25) candidatePhone = it },
                label = "WhatsApp / Mobile Number *",
                placeholder = "+91 98111 00000",
                keyboardType = KeyboardType.Phone,
                testTag = "apply_input_phone"
            )

            Text(
                text = "TAP YOUR DEPARTMENT / ROLE",
                style = MaterialTheme.typography.labelSmall.copy(color = MilaChampagneGold)
            )
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                HospitalityDepartment.entries.forEach { dept ->
                    val selected = !isCustomDepartment && selectedDepartment == dept
                    FilterChip(
                        selected = selected,
                        onClick = {
                            isCustomDepartment = false
                            selectedDepartment = dept
                        },
                        label = { Text(dept.label) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = MilaChampagneGold,
                            selectedLabelColor = MaterialTheme.colorScheme.onPrimary,
                            containerColor = MilaCharcoalDeep,
                            labelColor = MilaIvoryMuted
                        ),
                        border = FilterChipDefaults.filterChipBorder(
                            enabled = true,
                            selected = selected,
                            borderColor = MilaCharcoalBorder,
                            selectedBorderColor = MilaChampagneGold
                        ),
                        modifier = Modifier.testTag("apply_dept_${dept.name}")
                    )
                }
                FilterChip(
                    selected = isCustomDepartment,
                    onClick = { isCustomDepartment = true },
                    label = { Text("Other (Write Own)") },
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = MilaChampagneGold,
                        selectedLabelColor = MaterialTheme.colorScheme.onPrimary,
                        containerColor = MilaCharcoalDeep,
                        labelColor = MilaIvoryMuted
                    ),
                    border = FilterChipDefaults.filterChipBorder(
                        enabled = true,
                        selected = isCustomDepartment,
                        borderColor = MilaCharcoalBorder,
                        selectedBorderColor = MilaChampagneGold
                    ),
                    modifier = Modifier.testTag("apply_dept_CUSTOM")
                )
            }

            AnimatedVisibility(visible = isCustomDepartment || showOptionalDetails) {
                MilaFormField(
                    value = customDepartmentRole,
                    onValueChange = { if (it.length <= 100) customDepartmentRole = it },
                    label = if (isCustomDepartment) {
                        "Write Your Department / Role *"
                    } else {
                        "Specific Role / Designation (Optional)"
                    },
                    placeholder = "e.g., CDP, Commis 1, Sous Chef, Captain, Steward",
                    testTag = "apply_input_custom_department"
                )
            }

            Card(
                colors = CardDefaults.cardColors(containerColor = MilaCharcoalDeep),
                border = BorderStroke(1.dp, if (attachedCvName != null) MilaEmerald else MilaCharcoalBorder),
                shape = MaterialTheme.shapes.small,
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Description,
                            contentDescription = null,
                            tint = if (attachedCvName != null) MilaEmerald else MilaChampagneGold,
                            modifier = Modifier.size(18.dp)
                        )
                        Text(
                            text = if (attachedCvName != null) {
                                "CV attached: $attachedCvName"
                            } else {
                                "CV / Resume (Optional — Apply even without CV)"
                            },
                            style = MaterialTheme.typography.bodySmall.copy(
                                color = if (attachedCvName != null) MilaIvory else MilaWarmStone
                            )
                        )
                    }
                    if (supabaseTalentClient != null) {
                        GoldOutlineButton(
                            text = when {
                                isUploadingCv -> "Uploading CV..."
                                attachedCvName != null -> "Update CV"
                                else -> "Upload CV (Optional)"
                            },
                            onClick = {
                                if (!isUploadingCv) {
                                    cvPicker.launch(CandidateValidator.ALLOWED_CV_MIME_TYPES.toTypedArray())
                                }
                            },
                            testTag = "apply_upload_cv_button",
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
            }

            Card(
                colors = CardDefaults.cardColors(containerColor = MilaCharcoalDeep),
                border = BorderStroke(1.dp, MilaGoldSubtle),
                shape = MaterialTheme.shapes.small,
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.fillMaxWidth()) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .minimumInteractiveComponentSize()
                            .heightIn(min = 48.dp)
                            .clickable { showOptionalDetails = !showOptionalDetails }
                            .padding(horizontal = 14.dp, vertical = 12.dp)
                            .testTag("apply_toggle_optional_details"),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = if (showOptionalDetails) "Hide Optional Details" else "Add More Details (Optional)",
                                style = MaterialTheme.typography.labelLarge.copy(
                                    color = MilaChampagneGold,
                                    fontWeight = FontWeight.SemiBold
                                )
                            )
                            Text(
                                text = "Experience years, current hotel, email & short note",
                                style = MaterialTheme.typography.labelSmall.copy(color = MilaWarmStone)
                            )
                        }
                        Icon(
                            imageVector = if (showOptionalDetails) Icons.Rounded.ExpandLess else Icons.Rounded.ExpandMore,
                            contentDescription = if (showOptionalDetails) "Collapse optional details" else "Expand optional details",
                            tint = MilaChampagneGold
                        )
                    }

                    AnimatedVisibility(visible = showOptionalDetails) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(start = 12.dp, end = 12.dp, bottom = 14.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            HorizontalDivider(color = MilaGoldSubtle)
                            MilaFormField(
                                value = yearsExpText,
                                onValueChange = { input ->
                                    if (input.length <= 2 && input.all { it.isDigit() }) {
                                        yearsExpText = input
                                    }
                                },
                                label = "Years of Experience (Optional — 0 for Fresher)",
                                placeholder = "e.g., 0, 2, 5",
                                keyboardType = KeyboardType.Number,
                                testTag = "apply_input_experience"
                            )
                            MilaFormField(
                                value = currentProperty,
                                onValueChange = { if (it.length <= 120) currentProperty = it },
                                label = "Current / Recent Hotel or Restaurant (Optional)",
                                placeholder = "e.g., Taj, Oberoi, or Restaurant Name",
                                testTag = "apply_input_property"
                            )
                            MilaFormField(
                                value = candidateEmail,
                                onValueChange = { if (it.length <= 120) candidateEmail = it },
                                label = "Email Address (Optional)",
                                placeholder = "you@example.com",
                                keyboardType = KeyboardType.Email,
                                testTag = "apply_input_email"
                            )
                            MilaFormField(
                                value = coverNote,
                                onValueChange = { if (it.length <= 1000) coverNote = it },
                                label = "Short Note (Optional)",
                                placeholder = "Brief highlights or availability...",
                                minLines = 2,
                                testTag = "apply_input_note"
                            )
                        }
                    }
                }
            }

            validationError?.let { error ->
                Text(
                    text = error,
                    style = MaterialTheme.typography.bodySmall.copy(color = MilaTerracotta)
                )
            }

            Spacer(modifier = Modifier.height(4.dp))
            GoldFilledButton(
                text = if (isSubmitting) "Submitting Application..." else "Quick Apply Now",
                enabled = !isSubmitting && !isUploadingCv,
                testTag = "submit_application_button",
                modifier = Modifier.fillMaxWidth(),
                onClick = {
                    val years = if (yearsExpText.isBlank()) 0L else yearsExpText.toLongOrNull()
                    val trimmedCustomDept = customDepartmentRole.trim()
                    validationError = when {
                        isCustomDepartment && trimmedCustomDept.length < 2 ->
                            "Please write your department or role (e.g., CDP, Commis 1)."
                        else -> validateApplication(
                            candidateName, candidateEmail, candidatePhone, years
                        )
                    }
                    if (validationError == null && years != null) {
                        val safeEmail = candidateEmail.trim().ifBlank {
                            supabaseSession?.email?.takeIf { it.isNotBlank() }
                                ?: currentUser?.email?.takeIf { it.isNotBlank() }
                                ?: "${candidatePhone.filter { it.isDigit() }.ifBlank { "candidate" }}@phone.mila.local"
                        }
                        val resolvedDepartmentLabel = when {
                            isCustomDepartment -> trimmedCustomDept
                            trimmedCustomDept.isNotEmpty() -> "${selectedDepartment.label} — $trimmedCustomDept"
                            else -> selectedDepartment.label
                        }
                        val combinedNote = buildString {
                            append("Department / Role: $resolvedDepartmentLabel")
                            val extra = coverNote.trim()
                            if (extra.isNotEmpty()) {
                                append(" | ")
                                append(extra)
                            }
                        }
                        onSubmit(
                            JobApplication(
                                roleId = role.id,
                                roleTitle = role.title,
                                location = role.location,
                                candidateName = candidateName.trim(),
                                candidateEmail = safeEmail,
                                candidatePhone = candidatePhone.trim(),
                                yearsExperience = years,
                                currentProperty = currentProperty.trim().ifBlank { "Hospitality Professional" },
                                coverNote = combinedNote,
                                cvFileName = attachedCvName
                            )
                        )
                    }
                }
            )
        }
    }
}

@Composable
internal fun MilaFormField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    placeholder: String,
    testTag: String,
    keyboardType: KeyboardType = KeyboardType.Text,
    minLines: Int = 1
) {
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = { Text(label, color = MilaWarmStone) },
        placeholder = { Text(placeholder, color = MilaWarmStone) },
        minLines = minLines,
        maxLines = if (minLines > 1) 6 else 1,
        singleLine = minLines == 1,
        keyboardOptions = KeyboardOptions(keyboardType = keyboardType),
        colors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = MilaChampagneGold,
            unfocusedBorderColor = MilaCharcoalBorder,
            focusedContainerColor = MilaCharcoalDeep,
            unfocusedContainerColor = MilaCharcoalDeep,
            focusedTextColor = MilaIvory,
            unfocusedTextColor = MilaIvory
        ),
        shape = MaterialTheme.shapes.small,
        modifier = Modifier
            .fillMaxWidth()
            .testTag(testTag)
    )
}

private fun validateInquiry(
    propertyName: String,
    city: String,
    scaleSummary: String,
    contactName: String,
    contactEmail: String,
    contactPhone: String,
    briefNotes: String
): String? {
    return when {
        propertyName.trim().length < 2 -> "Please enter your property or business name (min 2 characters)."
        city.trim().length < 2 -> "Please enter the property city."
        scaleSummary.trim().isEmpty() -> "Please specify project scale (e.g., 80 Keys or 65 Covers)."
        contactName.trim().length < 2 -> "Please enter a contact name."
        !contactEmail.contains("@") || contactEmail.trim().length < 5 -> "Please enter a valid business email."
        contactPhone.trim().length < 7 -> "Please enter a valid contact phone number."
        briefNotes.trim().length < 5 -> "Please share your business requirements (min 5 characters)."
        else -> null
    }
}

private fun validateApplication(
    name: String,
    email: String,
    phone: String,
    years: Long?
): String? {
    return when {
        name.trim().length < 2 -> "Please enter your full name."
        phone.trim().length < 7 -> "Please enter a valid mobile number."
        years == null || years !in 0L..60L -> "Please enter your years of experience (0–60)."
        email.trim().isNotEmpty() && !email.contains("@") -> "Please enter a valid email address."
        else -> null
    }
}
