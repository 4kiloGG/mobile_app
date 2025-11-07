import { Stack } from 'expo-router';
import { CourseProvider } from '@/contexts/CourseContext';

export default function HubStackLayout() {
	return (
		<CourseProvider>
			<Stack screenOptions={{ headerShown: false }} />
		</CourseProvider>
	);
}
