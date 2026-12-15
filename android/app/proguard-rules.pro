# Rules for shrinking and scrambling the app's code (R8).
# Capacitor, Media3 and AndroidX bring their own rules. These cover the app's own parts.

# The app's own classes (main screen, radio player, radio bridge) keep their names.
# They are few and small, and the manifest and the web screens find them by name.
-keep class com.app.lalider.** { *; }

# The bridge between the web screens and Android, found at run time.
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface,*Annotation*,Signature,InnerClasses,EnclosingMethod

# Readable line numbers in crash reports.
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
