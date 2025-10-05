import React, { useState } from 'react';
import { View, Text, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import TextField from '../primitives/TextField';
import Button from '../primitives/Button';
import Select from '../primitives/Select';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { academicYearEnum, departmentEnum, profileUpdateSchema, ProfileUpdateInput } from '../../schemas/profile';

interface Props {
  onSubmit: (data: ProfileUpdateInput) => Promise<void> | void;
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

export default function CompleteProfileForm({ onSubmit, loading, animationValue }: Props) {
  const [phone, setPhone] = useState('');
  const [academicYear, setAcademicYear] = useState<string | null>(null);
  const [department, setDepartment] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ phone?: string; academic_year?: string; department?: string }>({});
  const { colors } = useThemeTokens();

  const handleSubmit = async () => {
    const parsed = profileUpdateSchema.safeParse({ 
      phone: phone || undefined, 
      academic_year: academicYear || undefined, 
      department: department || undefined 
    });
    
    if (!parsed.success) {
      const fieldErrors: any = {};
      parsed.error.issues.forEach(issue => {
        const field = issue.path[0];
        if (!fieldErrors[field]) {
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
      <View className="space-y-5">
        <TextField
          variant="floating"
          label="Phone Number"
          value={phone}
          onChangeText={setPhone}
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
            onChange={setAcademicYear} 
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
            onChange={setDepartment} 
            error={errors.department}
            placeholder="Select your department"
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
