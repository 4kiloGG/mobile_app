import React, { useState } from 'react';
import { View } from 'react-native';
import TextField from '../primitives/TextField';
import Button from '../primitives/Button';
import { Typography } from '../primitives/Typography';
import Select from '../primitives/Select';
import { academicYearEnum, departmentEnum, profileUpdateSchema, ProfileUpdateInput } from '../../schemas/profile';

interface Props {
  onSubmit: (data: ProfileUpdateInput) => Promise<void> | void;
  loading?: boolean;
}

const yearOptions = academicYearEnum.options.map(v => ({ label: v.charAt(0).toUpperCase() + v.slice(1), value: v }));
const deptOptions = departmentEnum.options.map(v => ({ label: v.charAt(0).toUpperCase() + v.slice(1), value: v }));

export default function CompleteProfileForm({ onSubmit, loading }: Props) {
  const [phone, setPhone] = useState('');
  const [academicYear, setAcademicYear] = useState<string | null>(null);
  const [department, setDepartment] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ phone?: string; academic_year?: string; department?: string }>({});

  const handleSave = async () => {
    const parsed = profileUpdateSchema.safeParse({ phone: phone || undefined, academic_year: academicYear || undefined, department: department || undefined });
    if (!parsed.success) {
      const fieldErrors: any = {};
      parsed.error.issues.forEach(i => { const k = i.path[0]; if (!fieldErrors[k]) fieldErrors[k] = i.message; });
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    await onSubmit(parsed.data);
  };

  return (
    <View className="mt-2">
      <Typography variant="headingLg" className="mb-2 text-center">Complete your profile</Typography>
      <Typography variant="bodySmMuted" className="mb-6 text-center">Add a few details so we can personalize your experience.</Typography>
      <TextField placeholder="Phone (e.g. +1 555 123 4567)" value={phone} onChangeText={setPhone} autoCapitalize="none" keyboardType="phone-pad" error={errors.phone} />
      <Select label="Academic Year" value={academicYear} options={yearOptions} onChange={setAcademicYear} error={errors.academic_year} />
      <Select label="Department" value={department} options={deptOptions} onChange={setDepartment} error={errors.department} />
      <Button title="Save" onPress={handleSave} loading={loading} className="w-full mt-2" />
    </View>
  );
}
