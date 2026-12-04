# ============================================================================
# MILA Hospitality Consultant — R8 / ProGuard Optimization Rules
# Enables full DEX code shrinking, optimization, and obfuscation for Google Play
# while preserving Firestore reflective models and readable crash mapping.
# ============================================================================

# Preserve line numbers for Play Console R8 deobfuscation mapping
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# Preserve @Keep annotated classes & members (used by Firestore/Auth/FCM models)
-keep @androidx.annotation.Keep class * { *; }
-keepclassmembers class * {
    @androidx.annotation.Keep *;
}

# Preserve Firestore POJOs annotated with @IgnoreExtraProperties or @PropertyName
-keep @com.google.firebase.firestore.IgnoreExtraProperties class * {
    public <init>(...);
    public <fields>;
    public <methods>;
}
-keepclassmembers class * {
    @com.google.firebase.firestore.PropertyName *;
    @com.google.firebase.firestore.DocumentId *;
    @com.google.firebase.firestore.ServerTimestamp *;
}
