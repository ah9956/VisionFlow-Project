// Bringing in useMemo to handle heavy math calculations efficiently
import React, { useMemo } from "react";
import { StyleSheet, Text, View, ScrollView, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "react-native-vector-icons/Ionicons";

const StreakXpScreen = ({ route, navigation }) => {
  // Grab the stats passed from the Dashboard. 
  // If they are missing, provide a safe default of all zeros.
  const stats = route?.params?.stats || { streak: 0, xp: 0, completed: 0, missed: 0 };

  // --- THE MATH ENGINE ---
  // useMemo runs this logic once and remembers the results. 
  // It only re-runs if the 'stats' variable changes.
  const { currentLevel, currentLevelProgress, progressPercentage, accuracy } = useMemo(() => {
    
    // Every 100 points equals 1 level. We add 1 so a brand new user is Level 1, not Level 0.
    const level = Math.floor((stats?.xp || 0) / 100) + 1;
    
    // The modulo operator (%) gives us the remainder. 
    // Example: 240 % 100 = 40. The user is 40 points into their current level.
    const progress = (stats?.xp || 0) % 100;

    // Total tasks = things they finished + things they failed to do.
    const totalProcessed = (stats?.completed || 0) + (stats?.missed || 0);
    
    // Calculate the percentage of tasks they actually finished. 
    // If they haven't had any tasks yet, default to 100% so they don't see a scary 0%.
    const calculatedAccuracy =
      totalProcessed === 0 ? 100 : Math.round(((stats?.completed || 0) / totalProcessed) * 100);

    // Package all these answers up so we can use them in the UI below.
    return {
      currentLevel: level,
      currentLevelProgress: progress,
      progressPercentage: `${Math.min(progress, 100)}%`, // Ensures the bar never breaks past 100%
      accuracy: calculatedAccuracy,
    };
  }, [stats]); // The dependency array: tells useMemo what variable to watch for changes.

  // --- THE USER INTERFACE ---
  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      
      {/* Custom Header with a back button */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFD700" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Progress</Text>
        <View style={styles.headerRightSpacer} /> 
        {/* The spacer keeps the title perfectly centered by mimicking the width of the back button */}
      </View>

      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        
        {/* --- LEVEL BADGE (The big circle at the top) --- */}
        <View style={styles.levelContainer}>
          <View style={styles.levelBadge}>
            <Text style={styles.levelNumber}>{currentLevel}</Text>
          </View>
          <Text style={styles.levelText}>Level {currentLevel} Scholar</Text>
          <Text style={styles.xpText}>{stats?.xp || 0} Total XP</Text>
        </View>

        {/* --- PROGRESS BAR --- */}
        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>Next Level Progress</Text>
            <Ionicons name="trophy-outline" size={18} color="#FFD700" />
          </View>
          
          <View style={styles.progressBarBackground}>
            {/* The width of this green bar is controlled dynamically by our useMemo calculation */}
            <View style={[styles.progressBarFill, { width: progressPercentage }]} />
          </View>
          
          <Text style={styles.progressDetails}>
            {currentLevelProgress} / 100 XP to Level {currentLevel + 1}
          </Text>
        </View>

        {/* --- STATS GRID (Streak and Accuracy) --- */}
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statEmoji}>🔥</Text>
            <Text style={styles.statValue}>{stats?.streak || 0}</Text>
            <Text style={styles.statLabel}>Day Streak</Text>
          </View>

          <View style={styles.statBox}>
            <Text style={styles.statEmoji}>🎯</Text>
            <Text style={styles.statValue}>{accuracy}%</Text>
            <Text style={styles.statLabel}>Accuracy</Text>
          </View>
        </View>

        {/* --- BOTTOM REWARD BADGES --- */}
        <View style={styles.rewardRow}>
          <View style={styles.rewardBadge}>
            <Ionicons name="flash" size={18} color="#FFD700" />
            <Text style={styles.rewardText}>{stats?.xp || 0} XP</Text>
          </View>
          <View style={styles.rewardBadge}>
            <Ionicons name="trophy" size={18} color="#FFD700" />
            <Text style={styles.rewardText}>Level {currentLevel}</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

// ... (Styles remain the same, they are straightforward layout rules)
const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: "#121212" },
    container: { flex: 1, backgroundColor: "#121212" },
    content: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 30, alignItems: "center" },
  
    header: {
      height: 56,
      backgroundColor: "#121212",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 12,
      borderBottomWidth: 1,
      borderBottomColor: "#27272a",
    },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
    },
    headerTitle: {
      color: "#ffffff",
      fontSize: 18,
      fontWeight: "800",
      textAlign: "center",
    },
    headerRightSpacer: { width: 40 },
  
    levelContainer: { alignItems: "center", marginBottom: 28 },
    levelBadge: {
      width: 120,
      height: 120,
      borderRadius: 60,
      backgroundColor: "#1E1E1E",
      borderWidth: 4,
      borderColor: "#FFD700",
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 16,
      shadowColor: "#FFD700",
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.5,
      shadowRadius: 20,
      elevation: 10,
    },
    levelNumber: { fontSize: 48, fontWeight: "900", color: "#FFD700" },
    levelText: { fontSize: 24, fontWeight: "800", color: "#ffffff", marginBottom: 4 },
    xpText: { fontSize: 16, color: "#a1a1aa", fontWeight: "600" },
  
    progressCard: {
      width: "100%",
      backgroundColor: "#1E1E1E",
      borderRadius: 20,
      padding: 20,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: "#27272a",
    },
    progressHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 12,
    },
    progressTitle: { color: "#f4f4f5", fontSize: 16, fontWeight: "700" },
    progressBarBackground: {
      height: 12,
      backgroundColor: "#3f3f46",
      borderRadius: 6,
      overflow: "hidden",
      marginBottom: 10,
    },
    progressBarFill: { height: "100%", backgroundColor: "#4ade80", borderRadius: 6 },
    progressDetails: { color: "#a1a1aa", fontSize: 12, textAlign: "right", fontWeight: "600" },
  
    statsGrid: {
      flexDirection: "row",
      justifyContent: "space-between",
      width: "100%",
      marginBottom: 16,
    },
    statBox: {
      flex: 1,
      backgroundColor: "#1E1E1E",
      borderRadius: 20,
      paddingVertical: 20,
      paddingHorizontal: 12,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: "#27272a",
      marginHorizontal: 7,
      minHeight: 140,
    },
    statEmoji: { fontSize: 32, marginBottom: 8 },
    statValue: { fontSize: 24, fontWeight: "800", color: "#ffffff", marginBottom: 4 },
    statLabel: {
      fontSize: 12,
      color: "#a1a1aa",
      fontWeight: "600",
      textTransform: "uppercase",
      textAlign: "center",
    },
  
    rewardRow: {
      width: "100%",
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "stretch",
    },
    rewardBadge: {
      flex: 1,
      marginHorizontal: 6,
      backgroundColor: "#1E1E1E",
      borderWidth: 1,
      borderColor: "#27272a",
      borderRadius: 14,
      paddingVertical: 14,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
    },
    rewardText: {
      color: "#ffffff",
      fontWeight: "800",
      marginLeft: 8,
      fontSize: 14,
    },
  });
  
  export default StreakXpScreen;