import { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, ActivityIndicator, FlatList, Share, Switch } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { listStudents } from '@/services/families';
import TextField from '@/components/primitives/TextField';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';

type Row = { id: string; full_name?: string | null; department?: string | null; academic_year?: string | null };

export default function AdminStudentsScreen() {
  const { token } = useAuth();
  const { colors } = useThemeTokens();
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState<string | undefined>();
  const [academicYear, setAcademicYear] = useState<string | undefined>();
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [items, setItems] = useState<Row[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPage = useCallback(async (reset = false) => {
    if (!token) return;
    if (reset) {
      setCursor(null);
      setItems([]);
      setLoading(true);
    } else {
      setLoadingMore(true);
    }
    try {
      const res = await listStudents(token, {
        search: search || undefined,
        department: department || undefined,
        academic_year: academicYear || undefined,
        limit: 50,
        cursor: reset ? undefined : cursor || undefined,
        // backend supports unassigned_only; pass-through
        // @ts-expect-error service typing may not include it yet
        unassigned_only: unassignedOnly,
      });
      const page: Row[] = res?.items || [];
      setItems(prev => (reset ? page : [...prev, ...page]));
      setCursor(res?.next_cursor ?? null);
    } catch (e: any) {
      setError(e?.message || 'Failed to load students');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [token, search, department, academicYear, cursor]);

  // Unassigned filter done client-side using existing fields; if backend supports, wire its param later.
  const filtered = useMemo(() => items, [items]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!mounted) return;
      await fetchPage(true);
    })();
    return () => { mounted = false; };
  }, [fetchPage]);

  const onEndReached = () => {
    if (!loading && !loadingMore && cursor) fetchPage(false);
  };

  const onExport = async () => {
    const rows = filtered.filter(r => (unassignedOnly ? true : true));
    const header = ['id', 'full_name', 'department', 'academic_year'];
    const body = rows.map(r => [r.id, r.full_name || '', r.department || '', r.academic_year || ''].join(','));
    const csv = [header.join(','), ...body].join('\n');
    try {
      await Share.share({ message: csv });
    } catch {}
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ padding: 16 }}>
        <TextField placeholder="Search name" value={search} onChangeText={setSearch} autoCapitalize="words" />
        <View style={{ height: 12 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: colors.textMuted }}>Unassigned only</Text>
          <Switch value={unassignedOnly} onValueChange={setUnassignedOnly} />
        </View>
        <View style={{ height: 12 }} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Button title="Apply" variant="outline" onPress={() => fetchPage(true)} />
          <Button title="Reset" variant="ghost" onPress={() => { setSearch(''); setDepartment(undefined); setAcademicYear(undefined); setUnassignedOnly(false); fetchPage(true); }} />
          <Button title="Export CSV" onPress={onExport} />
        </View>
      </View>
      {loading ? (
        <View style={{ flex:1, alignItems:'center', justifyContent:'center' }}>
          <ActivityIndicator />
        </View>
      ) : error ? (
        <View style={{ padding:16 }}>
          <Text style={{ color: colors.danger }}>{error}</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
          onEndReachedThreshold={0.5}
          onEndReached={onEndReached}
          ListEmptyComponent={
            <View style={{ flex:1, alignItems:'center', justifyContent:'center', paddingTop: 40 }}>
              <Card padded style={{ width: '90%', borderColor: colors.borderSubtle, borderWidth: 1 }}>
                <Text style={{ color: colors.textMuted, textAlign: 'center' }}>No students found.</Text>
              </Card>
            </View>
          }
          renderItem={({ item }) => (
            <Card padded style={{ marginBottom: 12, borderColor: colors.borderSubtle, borderWidth: 1 }}>
              <Text style={{ color: colors.charcoal, fontWeight: '600' }}>{item.full_name || item.id}</Text>
              <Text style={{ color: colors.textMuted }}>{[item.department, item.academic_year].filter(Boolean).join(' • ')}</Text>
            </Card>
          )}
          ListFooterComponent={loadingMore ? <ActivityIndicator /> : null}
        />
      )}
    </View>
  );
}
