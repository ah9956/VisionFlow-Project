// This import handles all the touch gestures 
import "react-native-gesture-handler";

// useState helps us remember things (like if a menu is open) and useRef helps us hold onto values that shouldn't reset when the screen redraws.
import React, { useState, useRef } from "react";

// Tools for handling moving between screens
import { NavigationContainer, DarkTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

// Views are like containers, Text is for words, and Animated lets us make things move smoothly.
import {
  StatusBar,
  View,
  Text,
  TouchableOpacity,
  Animated,
  Dimensions,
  StyleSheet,
  Alert,
} from "react-native";

// A library of standard icons so we don't have to draw our own.
import Ionicons from "react-native-vector-icons/Ionicons";

// Kind of a tiny, simple database saved directly on the user's phone.
import AsyncStorage from "@react-native-async-storage/async-storage";

// The tool we use to let users log in with their Google accounts.
import { GoogleSignin } from "@react-native-google-signin/google-signin";

// Our App's Screens
// We import every screen the user can visit so we can register them in our navigation stack later.
import LoginScreen from "./screens/LoginScreen";
import DashboardScreen from "./screens/DashboardScreen";
import TaskDetailScreen from "./screens/TaskDetailScreen";
import StreakXpScreen from "./screens/StreakXpScreen";
import YouTubeRecommendationsScreen from "./screens/YouTubeRecommendationsScreen";
import CreateGroupTaskScreen from "./screens/CreateGroupTaskScreen";

// Create the "Stack". Imagine a stack of cards; as you go deeper into the app, a new screen is placed on top of the pile.
const Stack = createNativeStackNavigator();

// We need to know exactly how wide the user's screen is right now 
// so we know how far to slide the sidebar menu off-screen.
const { width } = Dimensions.get("window");

export default function App() {
  // Keeping track of whether our custom side menu is open or closed. Starts closed.
  const [isOpen, setIsOpen] = useState(false);
  
  // We need to know which screen the user is currently looking at. We start at Login.
  const [currentRoute, setCurrentRoute] = useState("Login");

  // This holds the actual animation value for the sidebar. 
  // It starts at negative 70% of the screen width, meaning it's hidden completely off the left edge.
  const slideAnim = useRef(new Animated.Value(-width * 0.7)).current;
  
  // A direct line to our navigation system so we can force screen changes from outside the usual flow.
  const navigationRef = useRef<any>(null);

  // Animation Controls

  // Slides the menu onto the screen
  const openSidebar = () => {
    Animated.timing(slideAnim, {
      toValue: 0, // Move it to the 0 position (fully visible on the left edge)
      duration: 250, // Take exactly a quarter of a second
      useNativeDriver: true, // Hand the math over to the phone's graphics chip so it doesn't lag
    }).start();
    setIsOpen(true); // Remember that it's open
  };

  // Slides the menu back off the screen
  const closeSidebar = () => {
    Animated.timing(slideAnim, {
      toValue: -width * 0.7, // Push it back off the left side
      duration: 220, // Slightly faster closing time feels snappier
      useNativeDriver: true,
    }).start();
    setIsOpen(false);
  };

  // if it's open, close it; if it's closed, open it.
  const toggleSidebar = () => {
    if (isOpen) closeSidebar();
    else openSidebar();
  };

  // When a user taps a menu item, we want to close the menu first, 
  // wait a tiny moment for the animation to look nice, and then change the screen.
  const navigateAndClose = (routeName: string, params?: any) => {
    closeSidebar();
    setTimeout(() => {
      navigationRef.current?.navigate(routeName, params);
    }, 120);
  };

  // Specialized Menu Actions

  // Fetches the last task the user looked at and jumps directly to its details
  const handleOpenTaskDetail = async () => {
    closeSidebar();
    
    // Look inside the phone's local storage for our saved assignment
    const raw = await AsyncStorage.getItem("@visionflow_last_selected_assignment");

    // If we didn't find anything, politely warn the user and stop here
    if (!raw) {
      Alert.alert("No task selected", "Open any assignment from Dashboard first.");
      return;
    }

    // Convert the saved text back into a usable object and go to the screen
    const assignment = JSON.parse(raw);
    setTimeout(() => {
      navigationRef.current?.navigate("TaskDetail", { assignment });
    }, 120);
  };

  // Grabs the user's points and streaks from storage and opens their progress screen
  const handleOpenProgress = async () => {
    closeSidebar();
    const raw = await AsyncStorage.getItem("@visionflow_latest_stats");
    
    // If we find stats, use them. If not, start them off with a clean slate of zeros.
    const stats = raw
      ? JSON.parse(raw)
      : { streak: 0, xp: 0, completed: 0, missed: 0 };

    setTimeout(() => {
      navigationRef.current?.navigate("StreakXp", { stats });
    }, 120);
  };

  // Safely logs the user out and wipes their local data so the next person starts fresh
  const handleLogout = async () => {
    closeSidebar();
    
    try {
      await GoogleSignin.signOut();
    } catch (e) {
      // If Google signout fails, we just log it. We still want to clear local data anyway.
      console.log("Google signout warning:", e);
    }

    await AsyncStorage.clear(); // Wipe the local phone database clean
    
    // Reset the whole navigation history so the user can't press the "back" button to get back in.
    navigationRef.current?.reset({
      index: 0,
      routes: [{ name: "Login" }],
    });
  };

  // We only want the side menu button to appear if the user is actually inside the app, 
  // not stuck on the login screen.
  const showSidebar = currentRoute !== "Login";

  return (
    <View style={styles.root}>
      {/* Changes the top phone bar (battery, clock) to look good on a dark background */}
      <StatusBar barStyle="light-content" backgroundColor="#121212" />

      {/* The main wrapper that handles all the screen-to-screen movement */}
      <NavigationContainer
        theme={DarkTheme}
        ref={navigationRef}
        
        // When the navigation system first wakes up, figure out what screen we are on
        onReady={() => {
          const routeName = navigationRef.current?.getCurrentRoute()?.name || "Login";
          setCurrentRoute(routeName);
        }}
        
        // Every single time the screen changes, update our tracker
        onStateChange={() => {
          const routeName = navigationRef.current?.getCurrentRoute()?.name || "Login";
          setCurrentRoute(routeName);

          // Failsafe: If they somehow got sent to the Login screen but the menu is open, force it closed.
          if (routeName === "Login" && isOpen) {
            closeSidebar();
          }
        }}
      >
        <Stack.Navigator initialRouteName="Login">
          
          {/* Hiding the header on Login and Dashboard so they take up the full screen */}
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ headerShown: false }}
          />

          {/* We use a special function here so we can pass our 'toggleSidebar' function directly into the Dashboard.
              This is how the Dashboard knows how to open the menu! */}
          <Stack.Screen name="Dashboard" options={{ headerShown: false }}>
            {(props) => <DashboardScreen {...props} openMenu={toggleSidebar} />}
          </Stack.Screen>

          {/* The rest of these screens just use the standard header bar, customized to match our dark theme */}
          <Stack.Screen
            name="TaskDetail"
            component={TaskDetailScreen}
            options={{
              title: "Task Analysis",
              headerStyle: { backgroundColor: "#121212" },
              headerTintColor: "#FFD700", // Makes the back button and title gold
              headerShown: true,
            }}
          />

          <Stack.Screen name="StreakXp" options={{ headerShown: false }}>
            {(props) => <StreakXpScreen {...props} openMenu={toggleSidebar} />}
          </Stack.Screen>
          
          <Stack.Screen
            name="CreateGroupTask"
            component={CreateGroupTaskScreen}
            options={{
              title: "Team Projects",
              headerStyle: { backgroundColor: "#121212" },
              headerTintColor: "#FFD700",
              headerShown: true,
            }}
          />
          
          <Stack.Screen
            name="YouTubeRecommendations"
            component={YouTubeRecommendationsScreen}
            options={{
              title: "Video Tutorials",
              headerStyle: { backgroundColor: "#121212" },
              headerTintColor: "#FFD700",
              headerShown: true,
            }}
          />
        </Stack.Navigator>
      </NavigationContainer>

      {/* --- The Sidebar UI --- */}

      {/* The dark, semi-transparent background that dims the app when the menu is open.
          If the user taps anywhere on this dark area, it closes the menu. */}
      {showSidebar && isOpen && (
        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={closeSidebar}
        />
      )}

      {/* The actual sliding menu panel */}
      {showSidebar && (
        <Animated.View
          style={[styles.sidebar, { transform: [{ translateX: slideAnim }] }]}
        >
          <View style={styles.sidebarHeader}>
            <Text style={styles.sidebarTitle}>VisionFlow</Text>
            
            {/* The X button to close the menu. hitSlop makes the tap area larger than the icon itself so it's easier to hit. */}
            <TouchableOpacity
              onPress={closeSidebar}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={24} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* --- Menu Options --- */}
          
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigateAndClose("Dashboard")}
          >
            <Ionicons name="home-outline" size={22} color="#FFD700" />
            <Text style={styles.menuText}>Home</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} onPress={handleOpenProgress}>
            <Ionicons name="stats-chart-outline" size={22} color="#FFD700" />
            <Text style={styles.menuText}>My Progress</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} onPress={handleOpenTaskDetail}>
            <Ionicons name="document-text-outline" size={22} color="#FFD700" />
            <Text style={styles.menuText}>Task Analysis</Text>
          </TouchableOpacity>

          {/* This option passes a specific parameter (a timestamp) to the Dashboard to force a special event to happen */}
          <TouchableOpacity 
            style={styles.menuItem} 
            onPress={() => navigateAndClose("Dashboard", { triggerRoast: Date.now() })}
          >
            <Ionicons name="flame-outline" size={22} color="#ff4500" />
            <Text style={styles.menuText}>Roast Schedule</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.menuItem} 
            onPress={() => navigateAndClose("CreateGroupTask")}
          >
            <Ionicons name="people-outline" size={22} color="#FFD700" />
            <Text style={styles.menuText}>Group Tasks</Text>
          </TouchableOpacity>
          
          {/* The logout button sits at the bottom and is colored red for danger */}
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={22} color="#ef4444" />
            <Text style={[styles.menuText, { color: "#ef4444" }]}>Logout</Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
}

// --- Visual Styles ---
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#121212" }, // flex: 1 makes this take up the whole screen
  
  overlay: {
    ...StyleSheet.absoluteFillObject, // Magic shortcut to stretch over the entire screen
    backgroundColor: "rgba(0,0,0,0.8)", // Black color, 80% opaque
    zIndex: 99, // Guarantees this sits on top of the main app screens
  },
  
  sidebar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: width * 0.7, // Takes up 70% of the screen width
    backgroundColor: "#1E1E1E",
    zIndex: 100, // Sits on top of the overlay (which is 99)
    padding: 25,
    paddingTop: 60, // Pushes content down so it doesn't hide behind the phone's notch/camera
    borderRightWidth: 1,
    borderColor: "#333",
  },
  
  sidebarHeader: {
    flexDirection: "row", // Places the title and close button side-by-side
    alignItems: "center", // Centers them vertically
    justifyContent: "space-between", // Pushes the title to the left and close button to the right
    marginBottom: 30,
  },
  
  sidebarTitle: {
    color: "#FFD700",
    fontSize: 28,
    fontWeight: "900",
  },
  
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 18, // Gives the user a comfortably large area to tap
  },
  
  menuText: {
    color: "#fff",
    fontSize: 18,
    marginLeft: 15, // Puts space between the icon and the text
    fontWeight: "600",
  },
  
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: "auto", // This magic trick pushes the button all the way to the bottom of the menu
    paddingVertical: 20,
    borderTopWidth: 1,
    borderColor: "#333",
  },
});