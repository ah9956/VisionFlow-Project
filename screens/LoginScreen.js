// Bringing in standard React tools. useEffect lets us run code the moment the screen appears.
import React, { useEffect } from "react";

// Standard React Native UI building blocks.
import {
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity, // A button that responds to touch
  View,
  Platform, // Tells us if the user is on iOS or Android
  Alert, // Native popup boxes for errors
  Image,
} from "react-native";

// Local storage, so we can save their login key and they don't have to log in every time.
import AsyncStorage from "@react-native-async-storage/async-storage";

// The official Google Sign-In tools. statusCodes help us figure out exactly why a login failed.
import { GoogleSignin, statusCodes } from "@react-native-google-signin/google-signin";

// A special tool to draw smooth color gradients for the background.
import LinearGradient from "react-native-linear-gradient";

// Grabbing our image files from the local assets folder.
const googleLogo = require("../assets/google-icon.png");
const appLogo = require("../assets/icon.png");

// --- GOOGLE SETUP ---
// We must configure Google Sign-In before the user ever clicks the button.
GoogleSignin.configure({
  // The ID from Google Cloud that identifies this specific app
  webClientId:
    "YourIDFromGoogleCloud",
    
  // The specific permissions we are asking the user for. 
  // Notice we only ask for "readonly" access to keep their data safe!
  scopes: [
    "https://www.googleapis.com/auth/classroom.courses.readonly",
    "https://www.googleapis.com/auth/classroom.coursework.me.readonly",
    "https://www.googleapis.com/auth/drive.readonly",
  ],
  
  // This allows the app to refresh the token in the background if it expires.
  offlineAccess: true,
});

const LoginScreen = ({ navigation }) => {
  
  // --- AUTO-LOGIN CHECK ---
  // This runs exactly once, right when the screen opens.
  useEffect(() => {
    // If we need to tweak the top phone bar for Android later, we can do it here.
    if (Platform.OS === "android") {
      // Android specific status bar logic could go here
    }

    // Go look in the phone's memory to see if they logged in previously.
    AsyncStorage.getItem("@google_auth_token").then((token) => {
      // If we found a token, skip this screen completely and jump to the Dashboard.
      // We use "replace" so they can't hit the back button to return here.
      if (token) navigation.replace("Dashboard");
    });
  }, [navigation]);

  // --- THE LOGIN ACTION ---
  // Runs when they actually tap the "Sign in with Google" button.
  const handleGoogleSignIn = async () => {
    try {
      // First, make sure the phone is capable of doing a Google login.
      await GoogleSignin.hasPlayServices();
      
      // Pop open the Google account selector.
      await GoogleSignin.signIn();
      
      // If they approved it, grab the digital keys Google just handed us.
      const tokens = await GoogleSignin.getTokens();

      // Save the access token to the phone's hard drive so we can use it to fetch their assignments later.
      await AsyncStorage.setItem("@google_auth_token", tokens.accessToken);
      
      // Success! Send them to the Dashboard.
      navigation.replace("Dashboard");
      
    } catch (error) {
      // If something went wrong, let's figure out what it was so the app doesn't just crash.
      
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        // The user closed the login popup on purpose. No need to yell at them, just log it.
        console.log("User cancelled sign in");
      } else if (error.code === statusCodes.IN_PROGRESS) {
        // They double-tapped the button and it's already trying to log them in.
        console.log("Sign in already in progress");
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        // Their Android phone doesn't have Google Play installed (usually an issue on very old or custom phones).
        Alert.alert("Error", "Google Play Services not available on this device");
      } else {
        // Something else completely random broke. Show a generic error popup.
        console.log("Sign in error:", error);
        Alert.alert("Error", "Sign in failed. Please try again.");
      }
    }
  };

  // --- THE ACTUAL SCREEN LAYOUT ---
  return (
    // Instead of a solid background color, we use a nice gradient that fades from dark grey to a blue-grey.
    <LinearGradient colors={["#0a0a0a", "#1a1a2e"]} style={styles.container}>
      
      {/* Makes the phone's battery and wifi icons white so they show up on our dark background */}
      <StatusBar barStyle="light-content" />
      
      {/* --- TOP SECTION: THE LOGO --- */}
      <View style={styles.logoContainer}>
        <View style={styles.brandCard}>
          <Image source={appLogo} style={styles.brandLogo} />
          <Text style={styles.brandText}>VisionFlow</Text>
        </View>
      </View>

      {/* --- BOTTOM SECTION: THE LOGIN CARD --- */}
      <View style={styles.bottomCard}>
        <Text style={styles.welcomeText}>Welcome Back!</Text>
        <Text style={styles.descText}>
          Sign in with Google to securely access your Google Classroom assignments
        </Text>

        {/* The Google Button itself */}
        <TouchableOpacity style={styles.googleButton} onPress={handleGoogleSignIn}>
          <Image source={googleLogo} style={styles.googleLogo} />
          <Text style={styles.googleButtonText}>Sign in with Google</Text>
        </TouchableOpacity>

        {/* A tiny trust badge to make users feel safe giving us their data */}
        <Text style={styles.footerText}>Secured by Google OAuth • Read-only access</Text>
      </View>
    </LinearGradient>
  );
};

// --- VISUAL STYLES (The CSS) ---
const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center" }, // Centers everything on the screen
  
  logoContainer: { alignItems: "center", marginBottom: 50 }, // Pushes the logo up away from the login card
  
  // The bright gold box behind the logo
  brandCard: {
    width: 340,
    height: 160,
    backgroundColor: "#FFD700",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 20,
    flexDirection: "row", // Puts the picture and text side-by-side
  },
  
  brandLogo: { width: 72, height: 72, resizeMode: "contain", marginRight: 12 },
  brandText: { fontSize: 30, fontWeight: "bold" },
  
  // The dark floating box at the bottom
  bottomCard: {
    backgroundColor: "#1E1E1E",
    width: "85%", // Takes up most of the screen width, but leaves a nice margin
    borderRadius: 24,
    padding: 30,
    alignItems: "center",
    
    // These properties create a drop shadow to make the card look like it's floating
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 15 },
    shadowOpacity: 0.5,
    elevation: 15, // Required for shadows to work on Android
    
    borderWidth: 1,
    borderColor: "#333",
  },
  
  welcomeText: {
    fontSize: 26,
    fontWeight: "800",
    color: "#FFD700", // Bright gold text
    marginBottom: 8,
    textAlign: "center",
  },
  
  descText: {
    fontSize: 15,
    color: "#9ca3af", // Light grey text so it's not as loud as the welcome text
    textAlign: "center",
    lineHeight: 22, // Adds a little breathing room between lines of text
    marginBottom: 30, // Pushes the button down
  },
  
  googleButton: {
    flexDirection: "row", // Puts the Google icon and text side-by-side
    backgroundColor: "#FFD700",
    borderWidth: 1,
    borderColor: "#FFD700",
    borderRadius: 50, // Making the radius huge gives it perfectly rounded pill-shaped edges
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
    width: "100%", // Stretches to fill the card
  },
  
  googleLogo: { width: 22, height: 22, marginRight: 10, resizeMode: "contain" },
  
  googleButtonText: {
    fontSize: 18,
    fontWeight: "800",
    color: "#000000",
    textAlign: "center",
  },
  
  footerText: { marginTop: 25, fontSize: 12, color: "#52525b", textAlign: "center" },
});

export default LoginScreen;