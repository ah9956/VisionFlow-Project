// Bringing in standard React and React Native tools
import Ionicons from "react-native-vector-icons/Ionicons";
import { useState, useEffect, useCallback, useRef } from "react";
import {
  FlatList, // The best tool for rendering long, scrollable lists without lagging
  StyleSheet,
  Text,
  TouchableOpacity, // Buttons that fade slightly when you tap them
  View,
  Image,
  RefreshControl, // Gives us the "pull down to refresh" spinning wheel
  Alert, // Native pop-up warnings
  Modal, // A floating screen that pops up over the main app (used for the roast)
  ActivityIndicator, // The standard iOS/Android loading spinner
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage"; // Local phone database
import { SafeAreaView } from "react-native-safe-area-context"; // Keeps UI away from the phone notch/camera cutout

// A special hook that fires exactly when the user looks at this specific screen
import { useFocusEffect } from "@react-navigation/native";

// Pulling in our local image asset
const googleLogo = require("../assets/google-icon.png");

const DashboardScreen = ({ route, navigation, openMenu }) => {
  //  WHAT ARE WE LOOKING AT? 
  // Tracks if the user clicked the 'Assignments' (solo) or 'Team Projects' (group) tab
  const [activeTab, setActiveTab] = useState('solo'); 
  const [groupTasks, setGroupTasks] = useState([]);

  //  DATA & LOADING STATES 
  // isSyncing stops the user from pressing the sync button 10 times in a row
  const [isSyncing, setIsSyncing] = useState(false);
  const [assignments, setAssignments] = useState([]);
  
  // The gamification system. Starts at 0 until we load their real stats from storage.
  const [stats, setStats] = useState({
    streak: 0,
    xp: 0,
    completed: 0,
    missed: 0,
  });

  //  THE JOKE FEATURE 
  // Controls the popup window, the loading spinner inside it, and the text of the joke.
  const [isRoastModalVisible, setRoastModalVisible] = useState(false);
  const [isRoasting, setIsRoasting] = useState(false);
  const [roastText, setRoastText] = useState("");

  // A tiny flag so we don't accidentally load the initial app data twice on boot.
  const hasInitializedRef = useRef(false);

  //  THE AUTO-REFRESHER 
  // useFocusEffect runs every time the user navigates back to this screen. 
  // It guarantees the data is fresh if they just created a task or earned XP elsewhere.
  useFocusEffect(
    useCallback(() => {
      const loadDataOnFocus = async () => {
        try {
          // 1. Grab group tasks from memory, but filter out the ones they've already finished.
          const storedGroupRaw = await AsyncStorage.getItem('@visionflow_group_tasks');
          if (storedGroupRaw) {
            const allGroupTasks = JSON.parse(storedGroupRaw);
            const activeGroupTasks = allGroupTasks.filter(task => task.status !== 'completed');
            setGroupTasks(activeGroupTasks);
          }

          // 2. Grab their points and streaks so the top bar is accurate.
          const savedStatsRaw = await AsyncStorage.getItem('@visionflow_stats');
          if (savedStatsRaw) {
            setStats(JSON.parse(savedStatsRaw));
          }
        } catch (error) {
          console.error("Failed to load data on focus", error);
        }
      };
      
      loadDataOnFocus();
    }, [])
  );

  //  TALKING TO THE AI 
  // Sends a list of due dates to our n8n backend to get a funny, insulting joke about their schedule.
  const fetchRoast = async (forceRefresh = false) => {
    // If they already have a joke and didn't hit the "refresh" button, do nothing.
    if (roastText && !forceRefresh) return; 

    setIsRoasting(true);
    try {
      // We only send the title and due date to keep the internet request tiny and fast.
      const leanTasks = assignments.map(a => ({ title: a.title, due: a.dueDate }));

      // Asking the server for the joke
      const response = await fetch('https://vaccinial-unmetallurgically-chaya.ngrok-free.dev/webhook/roast-me', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tasks: leanTasks }) 
      });
      
      const data = await response.json();
      setRoastText(data.roast || "You're so cooked even the AI gave up."); 
    } catch (error) {
      console.error("Error fetching roast:", error);
      // Fallback text if their internet dies or the server crashes.
      setRoastText("The AI is too stunned by your procrastination to speak. Try connecting to n8n.");
    } finally {
      setIsRoasting(false); // Turn off the loading spinner
    }
  };

  // If the user clicked "Roast Schedule" from the side menu, it passes a parameter here to trigger it automatically.
  useEffect(() => {
    if (route?.params?.triggerRoast) {
      setRoastModalVisible(true);
      fetchRoast();
    }
  }, [route?.params?.triggerRoast]);

  // Pulls data from the phone's hard drive so the screen isn't empty while waiting for the internet.
  const loadSavedData = useCallback(async () => {
    try {
      let loadedAssignments = [];
      const savedAssignments = await AsyncStorage.getItem("@visionflow_assignments");
      if (savedAssignments) {
        loadedAssignments = JSON.parse(savedAssignments);
        setAssignments(loadedAssignments);
      }

      const savedStats = await AsyncStorage.getItem("@visionflow_stats");
      if (savedStats) setStats(JSON.parse(savedStats));

      return loadedAssignments;
    } catch (e) {
      console.log("Failed to load local data", e);
      return [];
    }
  }, []);

  //  THE BRAIN OF THE APP 
  // This talks to Google Classroom, figures out what is new, what is late, and awards points.
  const syncWithGoogleClassroom = useCallback(
    async (currentAssignments = []) => {
      if (isSyncing) return; // Prevent double-clicking
      setIsSyncing(true);

      try {
        const token = await AsyncStorage.getItem("@google_auth_token");
        if (!token) throw new Error("Please log in again.");

        // Send our current list to n8n so it only sends us the delta (what changed).
        const response = await fetch(
          "https://vaccinial-unmetallurgically-chaya.ngrok-free.dev/webhook/sync-classroom",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              access_token: token,
              known_assignments: currentAssignments,
              known_ids: currentAssignments.map((a) => a.id),
            }),
          }
        );

        if (!response.ok) throw new Error("n8n Server Error");

        const rawData = await response.json();
        const payload = Array.isArray(rawData) ? rawData[0] : rawData;

        const incomingNew = payload?.new_assignments || [];
        const incomingStatuses = payload?.status_updates || [];

        let updatedAssignments = [...currentAssignments];

        // Create a temporary copy of their stats to modify based on what they turned in.
        let newStats = {
          streak: stats?.streak || 0,
          xp: stats?.xp || 0,
          completed: stats?.completed || 0,
          missed: stats?.missed || 0,
        };

        const now = new Date();

        // Check if they turned anything in or missed a deadline since the last sync.
        incomingStatuses.forEach((update) => {
          const taskIndex = updatedAssignments.findIndex((a) => a.id === update.id);
          if (taskIndex === -1) return; // Task isn't in our list, ignore it.

          const task = updatedAssignments[taskIndex];

          // GOOD JOB: They turned it in! Award points and remove it from the list.
          if (update.status === "TURNED_IN") {
            newStats.streak += 1;
            newStats.xp += 100;
            newStats.completed += 1;
            updatedAssignments.splice(taskIndex, 1); 
          } 
          // Check for missed deadlines
          else if (task.dueDate !== "No Due Date") {
            let dueDateObj;

            // Date parsing because Google sends dates in a few different ugly formats.
            if (task.dueDate.includes("T")) {
              dueDateObj = new Date(task.dueDate);
            } else {
              const parts = task.dueDate.split("-");
              if (parts.length === 3) {
                // If they just gave us a day, assume it's due at 11:59 PM.
                dueDateObj = new Date(parts[0], parts[1] - 1, parts[2], 23, 59, 59);
              } else {
                dueDateObj = new Date(task.dueDate);
              }
            }

            // BAD JOB: The deadline passed and it wasn't turned in. Penalize them.
            if (dueDateObj.getTime() < now.getTime()) {
              newStats.streak = 0; // Streak broken
              newStats.xp = Math.max(0, newStats.xp - 50); // Lose 50 points, but no negative points
              newStats.missed += 1;
              updatedAssignments.splice(taskIndex, 1);
            }
          }
        });

        // Combine the old list (minus what was removed) with the brand new stuff.
        const merged = [...updatedAssignments, ...incomingNew];
        
        // Safety net: Ensure no duplicate tasks exist based on their ID.
        const uniqueById = Array.from(
          new Map(merged.map((item) => [item.id, item])).values()
        );

        // Update the screen!
        setAssignments(uniqueById);
        setStats(newStats);

        // Save everything to the phone so it's there next time they open the app.
        await AsyncStorage.setItem("@visionflow_assignments", JSON.stringify(uniqueById));
        await AsyncStorage.setItem("@visionflow_stats", JSON.stringify(newStats));
        await AsyncStorage.setItem("@visionflow_latest_assignments", JSON.stringify(uniqueById));
        await AsyncStorage.setItem("@visionflow_latest_stats", JSON.stringify(newStats));
      } catch (error) {
        console.error("Sync Error:", error);
        Alert.alert("Sync failed", "Could not sync assignments. Please try again.");
      } finally {
        setIsSyncing(false); // Done syncing, hide spinner
      }
    },
    [isSyncing, stats]
  );

  // Run the boot-up sequence exactly once.
  useEffect(() => {
    const initializeApp = async () => {
      if (hasInitializedRef.current) return;
      hasInitializedRef.current = true;

      const localData = await loadSavedData();
      await syncWithGoogleClassroom(localData);
    };

    initializeApp();
  }, [loadSavedData, syncWithGoogleClassroom]);

  // A helper function to make computer dates look pretty for humans.
  const formatDisplayDate = (dateString) => {
    if (dateString === "No Due Date") return dateString;
    try {
      let d;
      if (dateString.includes("T")) {
        d = new Date(dateString);
      } else {
        const parts = dateString.split("-");
        d = new Date(parts[0], parts[1] - 1, parts[2]);
      }
      return d.toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
    } catch {
      return dateString;
    }
  };

  //  HOW WE DRAW A SINGLE TASK CARD 
  
  // Blueprint for a Solo Task
  const renderSoloTask = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={async () => {
        // Save which one they clicked so the next screen knows what to show
        await AsyncStorage.setItem("@visionflow_last_selected_assignment", JSON.stringify(item));
        navigation.navigate("TaskDetail", { assignment: item });
      }}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.courseText}>{item.course}</Text>
        <Ionicons name="chevron-forward" size={20} color="#666" />
      </View>
      <Text style={styles.titleText}>{item.title}</Text>
      <View style={styles.dueRow}>
        <Ionicons name="calendar-outline" size={14} color="#ef4444" />
        <Text style={styles.dueText}>{formatDisplayDate(item.dueDate)}</Text>
      </View>
    </TouchableOpacity>
  );

  // Blueprint for a Group Task
  const renderGroupTask = ({ item }) => (
    <TouchableOpacity 
      style={[styles.card, styles.groupCardBorder]} 
      onPress={() => navigation.navigate('TaskDetail', { task: item })} 
    >
      <View style={styles.cardHeader}>
        <Text style={styles.groupTitleText}>{item.taskName}</Text>
        {item.status === 'completed' && <Ionicons name="checkmark-circle" size={20} color="#4ade80" />}
      </View>
      <View style={styles.dueRow}>
        <Ionicons name="time-outline" size={14} color="#ef4444" />
        <Text style={styles.dueText}>{item.deadline}</Text>
      </View>
      <View style={styles.groupFooter}>
        <Text style={styles.tagText}>👥 Team Project</Text>
        <Text style={styles.memberCount}>{item.members?.length || 0} Members</Text>
      </View>
    </TouchableOpacity>
  );

  //  WHAT ACTUALLY SHOWS ON SCREEN 
  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Top Header Row */}
      <View style={styles.topBar}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <TouchableOpacity onPress={openMenu} style={{ marginRight: 12 }}>
            <Ionicons name="menu-outline" size={28} color="#FFD700" />
          </TouchableOpacity>
          <Text style={styles.greeting}>Dashboard</Text>
        </View>

        {/* The Streak/XP Pill. Clicking it takes them to their progress page. */}
        <TouchableOpacity
          style={styles.statsBadge}
          onPress={() => navigation.navigate("StreakXp", { stats })}
        >
          <Text style={styles.statsText}>🔥 {stats.streak}</Text>
          <View style={styles.statsDivider} />
          <Text style={styles.statsText}>🏆 {stats.xp}</Text>
        </TouchableOpacity>
      </View>

      {/*  TAB SWITCHER BUTTONS  */}
      <View style={styles.tabContainer}>
        {/* If activeTab is 'solo', attach the extra gold highlighting style */}
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'solo' && styles.activeTab]}
          onPress={() => setActiveTab('solo')}
        >
          <Text style={[styles.tabText, activeTab === 'solo' && styles.activeTabText]}>
            Assignments
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'group' && styles.activeTab]}
          onPress={() => setActiveTab('group')}
        >
          <Text style={[styles.tabText, activeTab === 'group' && styles.activeTabText]}>
            Team Projects
          </Text>
        </TouchableOpacity>
      </View>

      {/*  CONTENT AREA (Based on which tab is clicked)  */}
      {activeTab === 'solo' ? (
        
        //  SOLO TAB CONTENT 
        <>
          <TouchableOpacity
            style={[styles.syncButton, isSyncing && styles.disabled]}
            onPress={() => syncWithGoogleClassroom(assignments)}
            disabled={isSyncing}
          >
            <Image source={googleLogo} style={styles.googleLogo} />
            <Text style={styles.syncButtonText}>
              {isSyncing ? "AI Syncing via n8n..." : "Sync with Google Classroom"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.roastDashButton} 
            onPress={() => {
              setRoastModalVisible(true);
              fetchRoast(); // Trigger the API call
            }}
          >
            <Text style={styles.roastDashText}>🔥 Roast My Schedule</Text>
          </TouchableOpacity>

          {/* List of Google Classroom tasks. If empty, show instructions. */}
          {assignments.length === 0 ? (
            <Text style={styles.emptyStateText}>Tap Sync to fetch your assignments.</Text>
          ) : (
            <FlatList
              data={assignments}
              keyExtractor={(item) => item.id} // How React tells items apart
              renderItem={renderSoloTask} // The blueprint function we wrote earlier
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              
              // This gives us the native iOS/Android "pull down to refresh" behavior
              refreshControl={
                <RefreshControl
                  tintColor="#FFD700"
                  colors={["#FFD700"]}
                  refreshing={isSyncing}
                  onRefresh={() => syncWithGoogleClassroom(assignments)}
                />
              }
            />
          )}
        </>
      ) : (
        
        //  GROUP TAB CONTENT 
        <>
          <FlatList
            data={groupTasks}
            keyExtractor={(item, index) => item.id ? item.id.toString() : index.toString()}
            renderItem={renderGroupTask}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            
            // Auto-displays this text if there are 0 group tasks
            ListEmptyComponent={
              <Text style={styles.emptyStateText}>No team projects yet. Tap the + to create one!</Text>
            }
          />

          {/* Floating Action Button (FAB) anchored to bottom right */}
          <TouchableOpacity 
            style={styles.fab} 
            onPress={() => navigation.navigate('CreateGroupTask')}
          >
            <Ionicons name="add" size={30} color="#000" />
          </TouchableOpacity>
        </>
      )}

      {/*  THE FLOATING ROAST MODAL  */}
      {/* Modals float over the entire screen, ignoring the normal layout */}
      <Modal
        animationType="fade"
        transparent={true} // Allows the dark background to be semi-transparent
        visible={isRoastModalVisible} // Only shows when this is true
        onRequestClose={() => setRoastModalVisible(false)} // Handles the Android back button
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.roastHeader}>Schedule Critic 💀</Text>
            
            {/* If the internet is still fetching the joke, show a spinner */}
            {isRoasting ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#ff4500" />
                <Text style={styles.loadingText}>Analyzing your poor life choices...</Text>
              </View>
            ) : (
              // Otherwise, show the joke!
              <>
                <Text style={styles.roastBody}>{roastText}</Text>
                <View style={styles.modalActions}>
                  <TouchableOpacity 
                    style={styles.refreshButton} 
                    onPress={() => fetchRoast(true)} 
                  >
                    <Ionicons name="refresh" size={20} color="#fff" />
                    <Text style={styles.refreshText}>New Joke</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.closeButton} 
                    onPress={() => setRoastModalVisible(false)}
                  >
                    <Text style={styles.closeText}>I'll go study</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

//  VISUAL STYLES (CSS in JS) 
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212" }, // The main dark mode background
  topBar: {
    flexDirection: "row", // Places things side by side horizontally
    justifyContent: "space-between", // Pushes the title left and stats right
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 10,
  },
  greeting: { fontSize: 24, fontWeight: "800", color: "#ffffff" },
  statsBadge: {
    flexDirection: "row",
    backgroundColor: "#1E1E1E",
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#27272a",
    alignItems: "center",
  },
  statsText: { color: "#FFD700", fontWeight: "800", fontSize: 14 },
  statsDivider: { width: 1, height: 14, backgroundColor: "#3f3f46", marginHorizontal: 8 },

  //  TABS 
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 15,
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 5,
  },
  tabButton: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 8 },
  activeTab: { backgroundColor: '#FFD700' }, // Gold background for the selected tab
  tabText: { color: '#a1a1aa', fontWeight: 'bold' },
  activeTabText: { color: '#000' }, // Black text for readability on the gold background

  syncButton: {
    flexDirection: "row",
    backgroundColor: "#FFD700",
    marginHorizontal: 20,
    borderRadius: 12,
    paddingVertical: 14,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10, 
  },
  disabled: { opacity: 0.7 }, // Make it slightly see-through when loading
  googleLogo: { width: 22, height: 22, marginRight: 10, resizeMode: "contain" },
  syncButtonText: { color: "#000000", fontSize: 16, fontWeight: "800" },
  
  // Padding at the bottom so the last item in the list isn't hidden behind the floating button
  listContent: { paddingHorizontal: 20, paddingBottom: 100 },
  
  //  CARDS 
  card: {
    backgroundColor: "#1E1E1E",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#27272a",
  },
  groupCardBorder: { borderColor: '#FFD700' }, // Gives group cards a special gold border
  cardHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  courseText: { fontSize: 13, color: "#FFD700", fontWeight: "700", textTransform: "uppercase" },
  titleText: { fontSize: 18, fontWeight: "700", color: "#f4f4f5", marginBottom: 12 },
  groupTitleText: { fontSize: 18, fontWeight: "700", color: "#FFD700", marginBottom: 12 },
  dueRow: { flexDirection: "row", alignItems: "center" },
  dueText: { fontSize: 14, color: "#ef4444", marginLeft: 6, fontWeight: "500" },
  
  groupFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 15, paddingTop: 10, borderTopWidth: 1, borderColor: '#3f3f46' },
  tagText: { color: '#a1a1aa', fontSize: 12, fontStyle: 'italic' },
  memberCount: { color: '#FFD700', fontSize: 12, fontWeight: 'bold' },

  emptyStateText: { color: "#a1a1aa", textAlign: "center", marginTop: 40 },

  roastDashButton: {
    backgroundColor: 'rgba(255, 69, 0, 0.15)',
    marginHorizontal: 20,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 69, 0, 0.5)',
  },
  roastDashText: { color: '#ff4500', fontWeight: 'bold', fontSize: 15 },
  
  //  FLOATING ACTION BUTTON 
  fab: {
    position: 'absolute', // Pulls it out of the normal layout flow to hover
    bottom: 30, // 30 pixels from the bottom of the screen
    right: 20, // 20 pixels from the right of the screen
    backgroundColor: '#FFD700',
    width: 60,
    height: 60,
    borderRadius: 30, // Exactly half of width/height makes it a perfect circle
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5, // Android drop shadow
  },

  //  MODAL 
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { backgroundColor: '#1E1E1E', borderRadius: 20, padding: 24, width: '100%', borderWidth: 1, borderColor: '#3f3f46' },
  roastHeader: { fontSize: 22, fontWeight: '900', color: '#ff4500', marginBottom: 15, textAlign: 'center' },
  loadingContainer: { paddingVertical: 30, alignItems: 'center' },
  loadingText: { color: '#a1a1aa', marginTop: 15, fontStyle: 'italic' },
  roastBody: { fontSize: 16, color: '#f4f4f5', lineHeight: 24, marginBottom: 30, textAlign: 'center' },
  modalActions: { flexDirection: 'row', justifyContent: 'space-between' },
  refreshButton: { flexDirection: 'row', backgroundColor: '#3f3f46', paddingVertical: 12, paddingHorizontal: 15, borderRadius: 10, alignItems: 'center', flex: 1, marginRight: 10, justifyContent: 'center' },
  refreshText: { color: '#fff', fontWeight: 'bold', marginLeft: 5 },
  closeButton: { backgroundColor: '#FFD700', paddingVertical: 12, paddingHorizontal: 15, borderRadius: 10, alignItems: 'center', flex: 1, justifyContent: 'center' },
  closeText: { color: '#000', fontWeight: 'bold' }
});

export default DashboardScreen;
```</Modal>