import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DISPLAY_QUERY_KEY, DISPLAY_RANGES, fetchDisplayRange, saveDisplayRange, type DisplayRange } from '@/lib/celebrationDisplay';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';

export default function EventsDisplaySelect() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: DISPLAY_QUERY_KEY, queryFn: fetchDisplayRange });
  const mutation = useMutation({
    mutationFn: saveDisplayRange,
    onSuccess: async range => {
      client.setQueryData(DISPLAY_QUERY_KEY, range);
      await client.invalidateQueries({ queryKey: ['events-announcements'] });
      toast({ title: 'Events display saved', description: 'Older announcements remain safely stored.' });
    },
    onError: () => toast({ title: 'Display not saved', description: 'Please try again. Your previous selection is unchanged.', variant: 'destructive' }),
  });
  return <div className="flex items-center gap-2">
    <span className="text-xs text-muted-foreground">Events display</span>
    <Select value={query.data ?? 'latest_two'} disabled={query.isPending || query.isError || mutation.isPending} onValueChange={value => mutation.mutate(value as DisplayRange)}>
      <SelectTrigger className="h-9 w-[210px] text-xs" aria-label="Events announcement display range"><SelectValue /></SelectTrigger>
      <SelectContent>{DISPLAY_RANGES.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
    </Select>
    {query.isError && <button className="text-xs text-destructive underline" onClick={() => void query.refetch()}>Retry display settings</button>}
  </div>;
}