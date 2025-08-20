/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all files that contain Nativewind classes.
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        forest: '#03291F',      // deep green brand base
        charcoal: '#333333',    // dark neutral
        olive: '#939139',       // secondary accent / supportive
        lemongrass: '#CDCC80',  // light accent / backgrounds
        surface: '#F4F7FA',     // app light surface background
      },
      fontFamily: {
        sans: ['Inter_400Regular', 'System'],
        inter: ['Inter_400Regular', 'System'],
        'inter-medium': ['Inter_500Medium', 'System'],
        'inter-semibold': ['Inter_600SemiBold', 'System'],
        'inter-bold': ['Inter_700Bold', 'System'],
        display: ['Sora_700Bold', 'System'],
        'display-semibold': ['Sora_600SemiBold', 'System'],
      }
    },
  },
  plugins: [],
}