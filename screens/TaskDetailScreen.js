import React, { useState } from "react";
import { 
  ScrollView, 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  Alert, 
  Linking // Used to open other apps on the phone (like the email app or browser)
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "react-native-vector-icons/Ionicons";
import AsyncStorage from "@react-native-async-storage/async-storage";

// --- HELPER FUNCTION ---
// Takes messy computer dates ("2023-11-05T14:30:00") and makes them pretty ("Nov 5, 2:30 PM")
const formatReadableDate = (isoString) => {
  if (!isoString || isoString === "No Due Date") return "No Due Date";
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return isoString;
    return d.toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return isoString; // Fallback to raw text if parsing breaks
  }
};

const TaskDetailScreen = ({ route, navigation }) => {
  // Grab the data passed from the Dashboard. 
  // It will either contain an 'assignment' (Solo) OR a 'task' (Group).
  const { assignment, task } = route.params || {};
  
  // A boolean flag we use to decide which version of the UI to draw.
  // The '!!' is a JavaScript trick that turns an object into 'true' or undefined into 'false'.
  const isGroupTask = !!task;

  // We put the group task into a local state so that if the user clicks "Mark as Done",
  // we can update the UI instantly without waiting to reload the screen.
  const [currentTask, setCurrentTask] = useState(task);

  // --- LOGIC FOR SOLO TASKS ---
  const readableDueDate = formatReadableDate(assignment?.dueDate);
  
  // Navigates to the YouTube screen, passing the title of the assignment so the next screen knows what to search for.
  const handleOpenRecommendations = () => {
    navigation.navigate("YouTubeRecommendations", {
      youtubeSearch: assignment?.youtubeSearch || assignment?.title || "",
    });
  };

  // --- LOGIC FOR GROUP TASKS ---
  const handleMarkDone = async () => {
    try {
      // 1. Fetch the master list of all group tasks from the phone's local storage
      const storedTasksRaw = await AsyncStorage.getItem('@visionflow_group_tasks');
      const storedTasks = storedTasksRaw ? JSON.parse(storedTasksRaw) : [];
      
      // Look through the list, find this specific task by its ID, and change its status
      const updatedTasks = storedTasks.map(t => 
        t.id === currentTask.id ? { ...t, status: 'completed' } : t
      );
      // Save the updated list back to the phone
      await AsyncStorage.setItem('@visionflow_group_tasks', JSON.stringify(updatedTasks));

      // 2. Reward the player by updating their global Stats
      const savedStatsRaw = await AsyncStorage.getItem('@visionflow_stats');
      let currentStats = savedStatsRaw ? JSON.parse(savedStatsRaw) : { streak: 0, xp: 0, completed: 0, missed: 0 };
      
      currentStats.streak += 1;
      currentStats.xp += 100; // Reward: +100 XP!
      currentStats.completed += 1;

      // Save their new high score to the phone
      await AsyncStorage.setItem('@visionflow_stats', JSON.stringify(currentStats));
      
      // Update the screen state just to be safe
      setCurrentTask({ ...currentTask, status: 'completed' });
      
      // 3. Show a celebration popup and kick them back to the Dashboard
      Alert.alert("Awesome!", "Task completed! +100 XP 🏆");
      navigation.goBack(); 
      
    } catch (error) {
      console.error("Error marking done", error);
      Alert.alert("Error", "Could not update task status.");
    }
  };

  // Uses the phone's native features to open the user's default Mail app
  const handleSendReminder = () => {
    // Mash all the team members' emails into one long string separated by commas
    const emails = currentTask.members.map(m => m.email).join(',');
    
    // encodeURIComponent makes sure spaces and special characters are safe for web links
    const subject = encodeURIComponent(`URGENT REMINDER: ${currentTask.taskName}`);
    const body = encodeURIComponent(`Hey team,\n\nJust a friendly reminder that our deadline for ${currentTask.taskName} is ${currentTask.deadline}.\n\nPlease make sure your parts are complete!\n\nLink: ${currentTask.documentLink}`);
    
    // The "mailto:" prefix is what tells the phone to open the email app
    Linking.openURL(`mailto:${emails}?subject=${subject}&body=${body}`);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.headerCard}>
          
          {/* --- DYNAMIC HEADER --- */}
          {/* We use ternary operators here to show either the group title OR the solo title */}
          <Text style={styles.courseTag}>{isGroupTask ? "Team Project" : assignment?.course}</Text>
          <Text style={styles.title}>{isGroupTask ? currentTask?.taskName : assignment?.title}</Text>

          <View style={styles.metaRow}>
            <Text style={styles.dueDate}>
              ⏳ {isGroupTask ? currentTask?.deadline : readableDueDate}
            </Text>
            
            {/* If it's a group task, show the Done/Pending badge. 
                If it's a solo task, show the Estimated Time badge. */}
            {isGroupTask ? (
              <View style={[styles.statusBadge, currentTask.status === 'completed' ? styles.statusDone : styles.statusPending]}>
                <Ionicons name={currentTask.status === 'completed' ? "checkmark-circle" : "time-outline"} size={14} color="#000" />
                <Text style={styles.statusText}>{currentTask.status === 'completed' ? 'DONE' : 'PENDING'}</Text>
              </View>
            ) : assignment?.estimatedTime ? (
              <View style={styles.timeBadge}>
                <Ionicons name="time-outline" size={14} color="#000" />
                <Text style={styles.timeText}>{assignment.estimatedTime}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.divider} />

          {/* =========================================
              VIEW MODE: GROUP TASK UI
              ========================================= */}
          {isGroupTask ? (
            <>
              <Text style={styles.sectionTitle}>Document / Resource Link</Text>
              <Text style={styles.description}>
                {currentTask.documentLink || "No link provided for this project."}
              </Text>

              <View style={styles.divider} />

              <Text style={styles.sectionTitle}>Team Roles</Text>
              <View style={styles.membersContainer}>
                {/* Loop through the array of members and draw a box for each one */}
                {currentTask.members?.map((member, index) => (
                  <View key={index} style={styles.memberBox}>
                    <View style={styles.memberHeader}>
                      <Text style={styles.memberName}>{member.name}</Text>
                      <Text style={styles.memberEmail}>{member.email}</Text>
                    </View>
                    <Text style={styles.memberPart}>Task: {member.part}</Text>
                  </View>
                ))}
              </View>

              {/* Action Buttons */}
              <View style={styles.buttonContainer}>
                <TouchableOpacity style={styles.emailBtn} onPress={handleSendReminder}>
                  <Ionicons name="mail" size={18} color="#fff" />
                  <Text style={styles.btnTextWhite}>Email Reminder</Text>
                </TouchableOpacity>

                {/* Only show the 'Mark as Done' button if the task isn't already finished */}
                {currentTask.status !== 'completed' && (
                  <TouchableOpacity style={styles.doneBtn} onPress={handleMarkDone}>
                    <Ionicons name="checkmark-done" size={18} color="#000" />
                    <Text style={styles.btnTextBlack}>Mark as Done</Text>
                  </TouchableOpacity>
                )}
              </View>
            </>
          ) : (
          /* =========================================
             VIEW MODE: SOLO ASSIGNMENT UI (Google Classroom)
             ========================================= */
            <>
              {/* Only show the AI breakdown box if the backend actually sent us a summary */}
              {assignment?.summary && (
                <View style={styles.aiBox}>
                  <Text style={styles.aiBoxTitle}>✨ AI Breakdown</Text>
                  <Text style={styles.aiBoxText}>{assignment.summary}</Text>
                </View>
              )}

              <TouchableOpacity style={styles.youtubeBtn} onPress={handleOpenRecommendations}>
                <Ionicons name="logo-youtube" size={18} color="#fff" />
                <Text style={styles.youtubeBtnText}>View Top 5 Video Tutorials</Text>
              </TouchableOpacity>

              <Text style={styles.sectionTitle}>Task Description</Text>
              <Text style={styles.description}>{assignment?.description}</Text>
            </>
          )}

        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

// ... (Styles remain the same)
const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: "#121212" },
    container: { flex: 1, backgroundColor: "#121212" },
    content: { paddingHorizontal: 20, paddingBottom: 40, paddingTop: 10 },
  
    headerCard: {
      backgroundColor: "#1E1E1E",
      borderRadius: 20,
      padding: 20,
      borderWidth: 1,
      borderColor: "#27272a",
    },
    courseTag: {
      color: "#FFD700",
      fontWeight: "700",
      fontSize: 12,
      textTransform: "uppercase",
      marginBottom: 8,
    },
    title: { fontSize: 24, fontWeight: "800", color: "#ffffff", marginBottom: 12 },
    
    metaRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 20,
    },
    dueDate: { fontSize: 14, color: "#ef4444", fontWeight: "600", flex: 1, marginRight: 8 },
    
    // Solo Badge
    timeBadge: {
      flexDirection: "row",
      backgroundColor: "#FFD700",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
      alignItems: "center",
    },
    timeText: { fontSize: 12, fontWeight: "800", color: "#000", marginLeft: 4 },
  
    // Group Badge
    statusBadge: {
      flexDirection: "row",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
      alignItems: "center",
    },
    statusPending: { backgroundColor: "#FFD700" },
    statusDone: { backgroundColor: "#4ade80" },
    statusText: { fontSize: 12, fontWeight: "800", color: "#000", marginLeft: 4 },
    
    divider: { height: 1, backgroundColor: "#333", marginBottom: 20, marginTop: 10 },
    sectionTitle: { fontSize: 16, fontWeight: "700", color: "#e4e4e7", marginBottom: 10 },
    description: { fontSize: 15, lineHeight: 24, color: "#9ca3af", marginBottom: 10 },
  
    // Solo specific
    aiBox: {
      backgroundColor: "#2d2d3d",
      padding: 16,
      borderRadius: 12,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: "#4ade80",
    },
    aiBoxTitle: { fontSize: 14, fontWeight: "800", color: "#4ade80", marginBottom: 6 },
    aiBoxText: { fontSize: 14, color: "#e4e4e7", lineHeight: 22 },
    youtubeBtn: {
      backgroundColor: "#ef4444",
      borderRadius: 12,
      paddingVertical: 14,
      paddingHorizontal: 14,
      marginBottom: 20,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
    },
    youtubeBtnText: { color: "#fff", fontSize: 15, fontWeight: "800", marginLeft: 8 },
  
    // Group specific
    membersContainer: { marginBottom: 20 },
    memberBox: {
      backgroundColor: "#2d2d3d",
      padding: 16,
      borderRadius: 12,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: "#3f3f46",
    },
    memberHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
    memberName: { fontSize: 16, fontWeight: "700", color: "#FFD700" },
    memberEmail: { fontSize: 12, color: "#9ca3af" },
    memberPart: { fontSize: 14, color: "#e4e4e7", lineHeight: 20 },
    buttonContainer: { marginTop: 10 },
    emailBtn: {
      backgroundColor: "#3b82f6",
      borderRadius: 12,
      paddingVertical: 14,
      marginBottom: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
    },
    doneBtn: {
      backgroundColor: "#4ade80",
      borderRadius: 12,
      paddingVertical: 14,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
    },
    btnTextWhite: { color: "#fff", fontSize: 15, fontWeight: "800", marginLeft: 8 },
    btnTextBlack: { color: "#000", fontSize: 15, fontWeight: "800", marginLeft: 8 },
  });
  
  export default TaskDetailScreen;