import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAdminCourse } from '@/contexts/AdminCourseContext';
import { useAuth } from '@/contexts/AuthContext';
import { getCourseOfferings, getOfferingSchedule } from '@/services/courses';
import Button from '@/components/primitives/Button';
import QRCodeGenerator from '@/components/QRCodeGenerator';
import ManualAttendanceForm from '@/components/ManualAttendanceForm';
import AttendanceRecordList from '@/components/composite/attendance/AttendanceRecordList';

export default function AdminCourseAttendance() {
  const { colors } = useThemeTokens();
  const { token, isAdmin } = useAuth();
  const { courseId } = useAdminCourse();
  const [offerings, setOfferings] = useState<any[]>([]);
  const [offeringsLoading, setOfferingsLoading] = useState(false);
  const [offeringId, setOfferingId] = useState<string | null>(null);
  const [weeks, setWeeks] = useState<Array<{ id: string; week_number: number }>>([]);
  const [selectedWeekId, setSelectedWeekId] = useState<string | null>(null);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [showManual, setShowManual] = useState(false);

  useEffect(() => {
    if (!token || !courseId) return;
    (async () => {
      setOfferingsLoading(true);
      try {
        const list = await getCourseOfferings(courseId, token);
        setOfferings(list || []);
        if (list?.length) setOfferingId(list[0].id);
      } finally { setOfferingsLoading(false); }
    })();
  }, [token, courseId]);

  useEffect(() => {
    if (!token || !offeringId) return;
    (async () => {
      setScheduleLoading(true);
      try {
        const resp = await getOfferingSchedule(offeringId, token);
        const wk = (resp.weeks || []).map(w => ({ id: w.week.id, week_number: w.week.week_number }));
        setWeeks(wk);
        setSelectedWeekId(wk[0]?.id ?? null);
      } finally { setScheduleLoading(false); }
    })();
  }, [token, offeringId]);

  if (!isAdmin) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><Text style={{ color: colors.textMuted }}>Admin only</Text></View>;

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text style={{ color: colors.charcoal, fontWeight:'700', fontSize: 18 }}>Attendance</Text>
      <Text style={{ color: colors.charcoal, fontWeight:'600' }}>Offering</Text>
      {offeringsLoading ? <ActivityIndicator /> : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {offerings.map(o => (
            <Pressable key={o.id} onPress={() => setOfferingId(o.id)} style={{ paddingVertical:6, paddingHorizontal:12, borderRadius:16, borderWidth:1, borderColor: o.id===offeringId? colors.primary: colors.borderSubtle, backgroundColor: o.id===offeringId? colors.primary: colors.surface }}>
              <Text style={{ color: o.id===offeringId? colors.bg: colors.textSubtle, fontWeight:'700' }}>{o.code || o.id.slice(0,6)}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      {offeringId && weeks.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap:8 }}>
          {weeks.map(w => (
            <Pressable key={w.id} onPress={()=>setSelectedWeekId(w.id)} style={{ paddingVertical:6, paddingHorizontal:12, borderRadius:16, borderWidth:1, borderColor: w.id===selectedWeekId? colors.primary: colors.borderSubtle, backgroundColor: w.id===selectedWeekId? colors.primary: colors.surface }}>
              <Text style={{ color: w.id===selectedWeekId? colors.bg: colors.textSubtle, fontWeight:'700' }}>Week {w.week_number}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <View style={{ flexDirection:'row', flexWrap:'wrap', gap:8 }}>
        {offeringId ? <Button title='Generate Offering QR' variant='outline' onPress={() => setShowQR(true)} /> : null}
        <Button title='Manual Attendance' variant='outline' onPress={() => setShowManual(true)} disabled={!offeringId} />
      </View>

      {scheduleLoading ? <ActivityIndicator/> : null}

      {token && offeringId && selectedWeekId ? (
        <AttendanceRecordList
          params={{ course_offering_id: offeringId, week_id: selectedWeekId }}
          title="Attendance records"
        />
      ) : null}

      {token && offeringId && (
        <QRCodeGenerator
          visible={showQR}
          onClose={() => setShowQR(false)}
          targetType='offering'
          targetId={offeringId}
          targetTitle={offerings.find(o => o.id === offeringId)?.label || offerings.find(o => o.id === offeringId)?.cohort || offeringId}
          token={token}
        />
      )}
      {token && (
        <ManualAttendanceForm
          visible={showManual}
          onClose={() => setShowManual(false)}
          token={token}
          forcedTarget={offeringId ? { type: 'offering', id: offeringId, week_id: selectedWeekId || undefined } : undefined}
        />
      )}
    </ScrollView>
  );
}
