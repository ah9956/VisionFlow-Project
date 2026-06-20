import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  ScrollView, 
  Alert
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

const CreateGroupTaskScreen = ({ navigation }) => {
  // Basic text states for the main task details
  const [taskName, setTaskName] = useState('');
  const [documentLink, setDocumentLink] = useState('');
  const [dateText, setDateText] = useState('');
  const [timeText, setTimeText] = useState('');
  
  // State for dynamic array of members. We start with one blank member block by default.
  // Using Date.now() as a quick way to generate a unique ID.
  const [members, setMembers] = useState([
    { id: Date.now().toString(), name: '', email: '', part: '', isDone: false }
  ]);

  // Adds a new, blank member object to the array, which causes React to draw a new form block
  const addMember = () => {
    setMembers([
      ...members, 
      { id: Date.now().toString(), name: '', email: '', part: '', isDone: false }
    ]);
  };

  // Finds a specific member by their ID and updates only the field they are typing in
  const updateMember = (id, field, value) => {
    const updated = members.map(member => 
      member.id === id ? { ...member, [field]: value } : member
    );
    setMembers(updated);
  };

  // Removes a member from the array, but prevents deleting the very last one
  const removeMember = (id) => {
    if (members.length === 1) {
      Alert.alert("Hold on", "You need at least one team member!");
      return;
    }
    setMembers(members.filter(m => m.id !== id));
  };

  // --- THE MAIN SAVE ACTION ---
  const handleSaveTask = async () => {
    
    // Safety check 1: Ensure core details exist
    if (!taskName || !dateText || !timeText) {
      Alert.alert("Missing Info", "Please provide a task name, date, and time.");
      return;
    }
    
    // Safety check 2: Strip out any blank member rows, and ensure there's at least one valid member left.
    // .trim() removes accidental spaces the user might have typed.
    const validMembers = members.filter(m => m.name.trim() && m.email.trim() && m.part.trim());
    if (validMembers.length === 0) {
      Alert.alert("Missing Team", "Please fully fill out at least one team member.");
      return;
    }

    const combinedDeadline = `${dateText} at ${timeText}`;

    // Package all our state into a clean Javascript object
    const newTask = {
      id: `group_${Date.now()}`,
      taskName,
      documentLink,
      deadline: combinedDeadline,
      members: validMembers,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    try {
      // --- 1. SAVE TO DEVICE ---
      // Get the old list, add our new task to the very front, and save it back
      const existingTasksRaw = await AsyncStorage.getItem('@visionflow_group_tasks');
      const existingTasks = existingTasksRaw ? JSON.parse(existingTasksRaw) : [];
      await AsyncStorage.setItem('@visionflow_group_tasks', JSON.stringify([newTask, ...existingTasks]));

      // Get the logged-in user's details so the email looks like it came from them
      const currentUser = GoogleSignin.getCurrentUser();
      const senderEmail = currentUser?.user?.email || "no-reply@visionflow.com";
      const senderName = currentUser?.user?.name || "A Team Member";

      // Combine all target emails into one string: "a@test.com, b@test.com"
      const toEmails = validMembers.map(m => m.email.trim()).join(',');
      
      // Build a neat text bulleted list of who is doing what
      const teamRolesText = validMembers.map(m => `- ${m.name}: ${m.part}`).join('\n');

      Alert.alert("Saving...", "Assigning task and notifying team.");
      
      // --- 2. SEND THE EMAILS VIA EMAILJS ---
      const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: 'service_4356no7',    
          template_id: 'template_bb00oun',  
          user_id: 'PiKhV3d_UrcPk0qTH', 
          accessToken: 'aWtfDEh-_WzLk0EVu1fsL', // Your private authorization key
          
          // These must perfectly match the variables in your EmailJS template!
          template_params: {
            to_email: toEmails,
            reply_to: senderEmail, 
            senderName: senderName,
            taskName: taskName,
            deadline: combinedDeadline,
            documentLink: documentLink || 'No link provided',
            teamRoles: teamRolesText
          }
        })
      });

      // If EmailJS rejects it, read the error text from the server and crash gracefully
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText);
      }

      Alert.alert("Success!", "Task saved and emails dispatched silently.");
      
      // Return to Dashboard!
      navigation.goBack();

    } catch (error) {
      console.error("EmailJS Error:", error);
      Alert.alert("EmailJS Failed", error.message || "Unknown API error occurred.");
    }
  };

  // --- THE UI RENDERING ---
  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* keyboardShouldPersistTaps="handled" means if they click a button while the keyboard is open, 
          it actually presses the button instead of just closing the keyboard. */}
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        
        {/* TOP SECTION: Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Project Details</Text>
          <TextInput
            style={styles.input}
            placeholder="Task Name (e.g., OS Final Project)"
            placeholderTextColor="#666"
            value={taskName}
            onChangeText={setTaskName}
          />
          
          {/* Side-by-side Date and Time inputs */}
          <View style={styles.dateTimeRow}>
            <View style={styles.halfInputContainer}>
              <Ionicons name="calendar-outline" size={18} color="#FFD700" style={styles.inputIcon} />
              <TextInput
                style={styles.halfInput}
                placeholder="Date"
                placeholderTextColor="#666"
                value={dateText}
                onChangeText={setDateText}
              />
            </View>
            
            <View style={styles.halfInputContainer}>
              <Ionicons name="time-outline" size={18} color="#FFD700" style={styles.inputIcon} />
              <TextInput
                style={styles.halfInput}
                placeholder="Time"
                placeholderTextColor="#666"
                value={timeText}
                onChangeText={setTimeText}
              />
            </View>
          </View>

          <TextInput
            style={styles.input}
            placeholder="Google Docs / Drive Link"
            placeholderTextColor="#666"
            value={documentLink}
            onChangeText={setDocumentLink}
            autoCapitalize="none" // Turns off auto-capitalization since URLs are lowercase
          />
        </View>

        {/* BOTTOM SECTION: The Team Array */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Team Members</Text>
          
          {/* Loop over our array of members and draw a form box for each one */}
          {members.map((member, index) => (
            <View key={member.id} style={styles.memberCard}>
              <View style={styles.memberHeader}>
                <Text style={styles.memberIndex}>Member {index + 1}</Text>
                
                {/* Trash can icon to delete this specific row */}
                <TouchableOpacity onPress={() => removeMember(member.id)}>
                  <Ionicons name="trash-outline" size={20} color="#ef4444" />
                </TouchableOpacity>
              </View>

              <TextInput
                style={styles.inputSmall}
                placeholder="Name (e.g., Afaan)"
                placeholderTextColor="#666"
                value={member.name}
                // Notice how we tell updateMember WHICH field we are modifying
                onChangeText={(text) => updateMember(member.id, 'name', text)}
              />
              <TextInput
                style={styles.inputSmall}
                placeholder="Email (e.g., i22xxxx@nu.edu.pk)"
                placeholderTextColor="#666"
                keyboardType="email-address" // Switches phone keyboard to one with an '@' symbol
                autoCapitalize="none"
                value={member.email}
                onChangeText={(text) => updateMember(member.id, 'email', text)}
              />
              <TextInput
                style={styles.inputSmall}
                placeholder="Assigned Part (e.g., Frontend Auth)"
                placeholderTextColor="#666"
                value={member.part}
                onChangeText={(text) => updateMember(member.id, 'part', text)}
              />
            </View>
          ))}

          {/* Button that pushes a new row into the array */}
          <TouchableOpacity style={styles.addMemberBtn} onPress={addMember}>
            <Ionicons name="add-circle-outline" size={20} color="#FFD700" />
            <Text style={styles.addMemberText}>Add Another Member</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>

      {/* FOOTER: Pinned to the bottom so it's always accessible */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.saveButton} onPress={handleSaveTask}>
          <Text style={styles.saveButtonText}>Save Task & Notify Team</Text>
          <Ionicons name="paper-plane-outline" size={20} color="#000" style={{ marginLeft: 8 }} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

// ... Visual Styles
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212" },
  scrollContent: { padding: 20 }, 
  section: { marginBottom: 30 },
  sectionTitle: { fontSize: 20, fontWeight: "800", color: "#FFD700", marginBottom: 15 },
  
  input: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 15,
    color: "#fff",
    fontSize: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#3f3f46"
  },

  dateTimeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  // flex: 0.48 makes each half take up 48% of the width, leaving a 4% gap in the middle
  halfInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#3f3f46",
    flex: 0.48, 
    paddingHorizontal: 10,
  },
  inputIcon: { marginRight: 5 },
  halfInput: {
    flex: 1,
    paddingVertical: 15,
    color: "#fff",
    fontSize: 14,
  },

  inputSmall: {
    backgroundColor: "#27272a",
    borderRadius: 8,
    padding: 12,
    color: "#fff",
    fontSize: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#3f3f46"
  },
  
  memberCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#FFD700"
  },
  memberHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
  memberIndex: { color: "#a1a1aa", fontWeight: "bold" },
  
  // Dashed border makes it look like a drop-zone or action area
  addMemberBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FFD700",
    borderStyle: "dashed",
  },
  addMemberText: { color: "#FFD700", fontWeight: "bold", marginLeft: 8 },
  
  footer: {
    backgroundColor: "#121212",
    padding: 20,
    paddingBottom: 25, 
    borderTopWidth: 1,
    borderColor: "#27272a"
  },
  saveButton: {
    backgroundColor: "#FFD700",
    flexDirection: "row",
    borderRadius: 12,
    paddingVertical: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  saveButtonText: { color: "#000", fontSize: 16, fontWeight: "800" },
});

export default CreateGroupTaskScreen;
```</ActivityIndicator>