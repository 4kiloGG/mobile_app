import '@testing-library/jest-native/extend-expect';

// Silence React Native animation/reanimated warnings in tests if needed.
const animatedHelperCandidates = [
	'react-native/Libraries/Animated/NativeAnimatedHelper',
	'react-native/Libraries/Animated/NativeAnimatedHelper/NativeAnimatedHelper',
];

for (const candidate of animatedHelperCandidates) {
	try {
		require.resolve(candidate);
		jest.mock(candidate);
		break;
	} catch (err) {
		// Module not found in this react-native release; continue checking other candidates.
	}
}
