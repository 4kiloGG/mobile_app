import { Alert, Platform } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { QueryKey } from '@tanstack/react-query';

import { useToast } from '@/components/primitives/Toast';
import { errorMessage } from '@/utils/error-message';

interface UseConfirmDeleteOptions {
  title: string;
  message: string;
  remove: () => Promise<unknown>;
  /** The lists that showed the item. */
  listKey: QueryKey;
  /** Leave the screen: the item no longer exists. */
  onDeleted: () => void;
}

/** Ask, delete, leave the screen and reload the lists. */
export function useConfirmDelete({ title, message, remove, listKey, onDeleted }: UseConfirmDeleteOptions) {
  const client = useQueryClient();
  const { show } = useToast();

  const mutation = useMutation({
    mutationFn: remove,
    onSuccess: () => {
      show('Deleted', 'success');
      onDeleted();
      void client.invalidateQueries({ queryKey: listKey });
    },
    onError: error => show(errorMessage(error, 'Failed to delete.'), 'error'),
  });

  const confirmDelete = () => {
    if (mutation.isPending) return;
    // Alert shows no buttons on web.
    if (Platform.OS === 'web') {
      if (window.confirm(message)) mutation.mutate();
      return;
    }
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => mutation.mutate() },
    ]);
  };

  return { confirmDelete, deleting: mutation.isPending };
}
