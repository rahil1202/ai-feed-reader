import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Text } from "react-native";
import { useSessionStore } from "@/store/sessionStore";
import { AuthScreen } from "@/screens/AuthScreen";
import { GrowthScreen } from "@/screens/GrowthScreen";
import { HomeScreen } from "@/screens/HomeScreen";
import { LibraryScreen } from "@/screens/LibraryScreen";
import { ProfileScreen } from "@/screens/ProfileScreen";
import { ReaderScreen } from "@/screens/ReaderScreen";
import { SaveContentScreen } from "@/screens/SaveContentScreen";
import { VaultScreen } from "@/screens/VaultScreen";
import { colors } from "@/theme/colors";
import { MainTabParamList, RootStackParamList } from "@/types/navigation";

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator<MainTabParamList>();

function MainTabs() {
  const iconMap: Record<keyof MainTabParamList, string> = {
    Home: "⌂",
    Library: "☰",
    Vault: "❖",
    Growth: "◌",
    Save: "+",
    Profile: "◔"
  };

  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.paper,
          borderTopColor: colors.border,
          height: 68,
          paddingBottom: 10,
          paddingTop: 8
        },
        tabBarActiveTintColor: colors.accentDeep,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: {
          fontWeight: "700",
          fontSize: 12
        },
        tabBarIcon: ({ color, focused }) => (
          <Text style={{ color, fontSize: focused ? 18 : 16 }}>{iconMap[route.name as keyof MainTabParamList]}</Text>
        )
      })}
    >
      <Tabs.Screen name="Home" component={HomeScreen} />
      <Tabs.Screen name="Library" component={LibraryScreen} />
      <Tabs.Screen name="Vault" component={VaultScreen} />
      <Tabs.Screen name="Growth" component={GrowthScreen} />
      <Tabs.Screen name="Save" component={SaveContentScreen} />
      <Tabs.Screen name="Profile" component={ProfileScreen} />
    </Tabs.Navigator>
  );
}

export function RootNavigator() {
  const session = useSessionStore((state) => state.session);

  return (
    <NavigationContainer
      theme={{
        ...DefaultTheme,
        colors: {
          ...DefaultTheme.colors,
          background: colors.cream,
          card: colors.paper,
          text: colors.text,
          border: colors.border,
          primary: colors.accentDeep
        }
      }}
    >
      <Stack.Navigator>
        {!session ? (
          <Stack.Screen name="Auth" component={AuthScreen} options={{ headerShown: false }} />
        ) : (
          <>
            <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
            <Stack.Screen
              name="Reader"
              component={ReaderScreen}
              options={({ route }) => ({
                title: route.params.title,
                headerStyle: {
                  backgroundColor: colors.paper
                },
                headerTintColor: colors.text,
                headerShadowVisible: false
              })}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
