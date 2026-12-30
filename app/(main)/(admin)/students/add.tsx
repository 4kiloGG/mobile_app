import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import Button from '@/components/primitives/Button';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import Select from '@/components/primitives/Select';
import TextField from '@/components/primitives/TextField';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { adminStudentInputSchema, AdminStudentFormInput } from '@/schemas/admin-student';
import { createAdminStudent } from '@/services/admin';
import { adminKeys } from '@/services/cache/keys-admin';
import { departmentOptions, batchYearOptions } from '@/utils/profile-options';

const emptyForm: AdminStudentFormInput = {
  first_name: '', last_name: '', email: '', password: '', phone: '', department: '',
  academic_year: '', batch_year: '', joined_on: '',
};
type FieldErrors = Partial<Record<keyof AdminStudentFormInput, string>>;

export default function AddAdminStudentScreen() {
  const { token } = useAuth();
  const { colors } = useThemeTokens();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const update = (field: keyof AdminStudentFormInput, value: string) => {
    setForm(current => ({ ...current, [field]: value }));
    setErrors(current => ({ ...current, [field]: undefined }));
    setFormError('');
  };

  const submit = async () => {
    const parsed = adminStudentInputSchema.safeParse(form);
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof AdminStudentFormInput;
        if (field && !next[field]) next[field] = issue.message;
      }
      setErrors(next);
      setFormError('Please fix the highlighted fields.');
      return;
    }
    if (!token) { setFormError('Your session expired. Sign in again.'); return; }

    const input = parsed.data;
    const batchYear = input.batch_year ? Number(input.batch_year) : undefined;
    const payload = {
      first_name: input.first_name,
      last_name: input.last_name,
      email: input.email,
      password: input.password,
      phone: input.phone || undefined,
      department: input.department || undefined,
      academic_year: input.academic_year || undefined,
      batch_year: batchYear,
      joined_on: input.joined_on || undefined,
    };
    setSaving(true);
    setErrors({});
    setFormError('');
    try {
      await createAdminStudent(payload, token);
      await queryClient.invalidateQueries({ queryKey: adminKeys.stats() });
      router.back();
    } catch (error: any) {
      const validationErrors = error?.meta?.validationErrors;
      const next: FieldErrors = {};
      if (Array.isArray(validationErrors)) {
        for (const detail of validationErrors) {
          const rawField = detail?.loc?.[detail.loc.length - 1];
          if (typeof rawField === 'string' && rawField in emptyForm) {
            const field = rawField as keyof AdminStudentFormInput;
            if (!next[field]) next[field] = String(detail?.msg || 'Invalid value');
          }
        }
      }
      const errCode = String(error?.code || '').toLowerCase();
      const errMsg = String(error?.message || '');
      if (!Object.keys(next).length && (errCode === 'batch_year_in_future' || errMsg.toLowerCase().includes('batch_year_in_future'))) {
        next.batch_year = 'Batch year cannot be in the future.';
      }
      if (!Object.keys(next).length && /email|already registered|already exists/i.test(errMsg)) {
        next.email = errMsg;
      }
      setErrors(next);
      setFormError(Object.keys(next).length ? 'Check the highlighted fields and try again.' : error?.message || 'Could not add student.');
    } finally {
      setSaving(false);
    }
  };

  const fields: { key: keyof AdminStudentFormInput; label: string; keyboardType?: 'email-address' | 'phone-pad' | 'numeric'; secureTextEntry?: boolean; autoCapitalize?: 'none' | 'words' }[] = [
    { key: 'first_name', label: 'First name', autoCapitalize: 'words' },
    { key: 'last_name', label: 'Last name', autoCapitalize: 'words' },
    { key: 'email', label: 'Email', keyboardType: 'email-address', autoCapitalize: 'none' },
    { key: 'password', label: 'Initial password', secureTextEntry: true, autoCapitalize: 'none' },
    { key: 'phone', label: 'Phone', keyboardType: 'phone-pad' },
    { key: 'academic_year', label: 'Academic year (e.g. 2)', keyboardType: 'numeric' },
    { key: 'joined_on', label: 'Joined on (YYYY-MM-DD, optional)', autoCapitalize: 'none' },
  ];

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ProfessionalHeader
        title="Add Student"
        subtitle="Account activates immediately"
        icon="person-add-outline"
        onBack={() => router.back()}
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Typography variant="bodySmMuted" style={{ marginBottom: 16 }}>
          The account will be active immediately. Any valid email address is accepted.
        </Typography>
      {fields.map(field => (
        <View key={field.key} style={{ marginBottom: 12 }}>
          <TextField
            label={field.label}
            variant="floating"
            value={form[field.key]}
            onChangeText={value => update(field.key, value)}
            error={errors[field.key]}
            keyboardType={field.keyboardType}
            secureTextEntry={field.secureTextEntry}
            autoCapitalize={field.autoCapitalize}
          />
        </View>
      ))}
      <View style={{ marginBottom: 12 }}>
        <Typography variant="bodySm" style={{ color: colors.textMuted, marginBottom: 6 }}>Batch (E.C. year joined)</Typography>
        <Select
          value={form.batch_year || null}
          options={batchYearOptions}
          onChange={value => update('batch_year', value)}
          error={errors.batch_year}
          placeholder="Select batch year"
        />
      </View>
      <View style={{ marginBottom: 12 }}>
        <Typography variant="bodySm" style={{ color: colors.textMuted, marginBottom: 6 }}>Department</Typography>
        <Select
          value={form.department || null}
          options={departmentOptions}
          onChange={value => update('department', value)}
          error={errors.department}
          placeholder="Select department"
        />
      </View>
        {formError ? (
          <Typography accessibilityRole="alert" variant="bodySm" style={{ color: colors.statusError, marginBottom: 12 }}>
            {formError}
          </Typography>
        ) : null}
        <Button title="Create student" onPress={submit} loading={saving} disabled={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
