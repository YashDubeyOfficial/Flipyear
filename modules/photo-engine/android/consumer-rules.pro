# ML Kit starts its parts by class name. Without their constructors, labels and faces fail in release builds.
-keep class * implements com.google.firebase.components.ComponentRegistrar { <init>(); }
