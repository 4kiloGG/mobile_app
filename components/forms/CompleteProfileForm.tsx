import React, { useState, useEffect } from 'react';
import { View, Text, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import TextField from '../primitives/TextField';
import Button from '../primitives/Button';
import Select from '../primitives/Select';
import ProfilePhotoPicker, { ProfilePhotoValue } from './ProfilePhotoPicker';
import { useThemeTokens } from '@/contexts/ThemeContext';
import {
  academicYearEnum,
  departmentEnum,
  genderEnum,
  languageEnum,
  completeProfileSchema,
  CompleteProfileInput,
} from '../../schemas/profile';

interface Props {
  onSubmit: (data: CompleteProfileInput) => Promise<void> | void;
  loading?: boolean;
  animationValue: Animated.Value;
}

const academicYearOptions = academicYearEnum.options.map(year => ({
  label: year.charAt(0).toUpperCase() + year.slice(1).replace(/_/g, ' '),
  value: year
}));

const departmentOptions = departmentEnum.options.map(dept => ({
  label: dept.charAt(0).toUpperCase() + dept.slice(1).replace(/_/g, ' '),
  value: dept
}));

const genderOptions = genderEnum.options.map(option => ({
  label: option === 'other' ? 'Other' : option.charAt(0).toUpperCase() + option.slice(1),
  value: option,
}));

const languageOptions = languageEnum.options.map(option => ({
  label: option.charAt(0).toUpperCase() + option.slice(1),
  value: option,
}));

export default function CompleteProfileForm({ onSubmit, loading, animationValue }: Props) {
  const [phone, setPhone] = useState('');
  const [academicYear, setAcademicYear] = useState<string | null>(null);
  const [department, setDepartment] = useState<string | null>(null);
  const [gender, setGender] = useState<string | null>(null);
  const [language, setLanguage] = useState<string | null>(null);
  const [photo, setPhoto] = useState<ProfilePhotoValue | null>(null);
  const [errors, setErrors] = useState<{
    phone?: string;
    academic_year?: string;
    department?: string;
    gender?: string;
    language?: string;
    profile_image_path?: string;
  }>({});
  const { colors } = useThemeTokens();

  useEffect(() => {
    if (photo?.path) {
      setErrors(prev => ({ ...prev, profile_image_path: undefined }));
    }
  }, [photo]);

  const handleSubmit = async () => {
    const parsed = completeProfileSchema.safeParse({
      phone,
      academic_year: academicYear,
      department,
      gender,
      language,
      profile_image_path: photo?.path,
    });

    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      parsed.error.issues.forEach(issue => {
        const field = issue.path[0];
        if (typeof field === 'string' && !fieldErrors[field]) {
          fieldErrors[field] = issue.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    await onSubmit(parsed.data);
  };

  return (
    <Animated.View 
      className="space-y-6"
      style={{
        opacity: animationValue?.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 1],
        }),
        transform: [{
          translateY: animationValue?.interpolate({
            inputRange: [0, 1],
            outputRange: [40, 0],
          }) || 0
        }]
      }}
    >
      <ProfilePhotoPicker value={photo} onChange={setPhoto} />
      {errors.profile_image_path && (
        <Text className="text-xs text-red-500 text-center">{errors.profile_image_path}</Text>
      )}

      <View className="space-y-5">
        <TextField
          variant="floating"
          label="Phone Number"
          value={phone}
          onChangeText={(val) => {
            setPhone(val);
            setErrors(prev => ({ ...prev, phone: undefined }));
          }}
          placeholder="Enter your phone number"
          keyboardType="phone-pad"
          leftIcon={<Ionicons name="call-outline" size={20} color={colors.textMuted} />}
          error={errors.phone}
        />
        
        <View className="space-y-3">
          <View className="flex-row items-center space-x-2">
            <Ionicons name="school-outline" size={20} color={colors.textMuted} />
            <Text className="text-sm text-on-background font-semibold">Academic Year</Text>
          </View>
          <Select 
            value={academicYear} 
            options={academicYearOptions} 
            onChange={(val) => {
              setAcademicYear(val);
              setErrors(prev => ({ ...prev, academic_year: undefined }));
            }}
            error={errors.academic_year}
            placeholder="Select your academic year"
          />
        </View>
        
        <View className="space-y-3">
          <View className="flex-row items-center space-x-2">
            <Ionicons name="library-outline" size={20} color={colors.textMuted} />
            <Text className="text-sm text-on-background font-semibold">Department</Text>
          </View>
          <Select 
            value={department} 
            options={departmentOptions} 
            onChange={(val) => {
              setDepartment(val);
              setErrors(prev => ({ ...prev, department: undefined }));
            }}
            error={errors.department}
            placeholder="Select your department"
          />
        </View>

        <View className="space-y-3">
          <View className="flex-row items-center space-x-2">
            <Ionicons name="male-female-outline" size={20} color={colors.textMuted} />
            <Text className="text-sm text-on-background font-semibold">Gender</Text>
          </View>
          <Select
            value={gender}
            options={genderOptions}
            onChange={(val) => {
              setGender(val);
              setErrors(prev => ({ ...prev, gender: undefined }));
            }}
            error={errors.gender}
            placeholder="Select your gender"
          />
        </View>

        <View className="space-y-3">
          <View className="flex-row items-center space-x-2">
            <Ionicons name="language-outline" size={20} color={colors.textMuted} />
            <Text className="text-sm text-on-background font-semibold">Preferred Language</Text>
          </View>
          <Select
            value={language}
            options={languageOptions}
            onChange={(val) => {
              setLanguage(val);
              setErrors(prev => ({ ...prev, language: undefined }));
            }}
            error={errors.language}
            placeholder="Select your language"
          />
        </View>
      </View>
      
      <Button 
        title="Complete Profile"
        variant="gradient"
        onPress={handleSubmit}
        loading={loading}
        style={{ marginTop: 32 }}
      />
    </Animated.View>
  );
}
