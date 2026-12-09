import { Skeleton } from "@/components/ui/Loading";

export default function PageLoading() {
    return (
        <div className="space-y-6">
            <Skeleton className="h-10 w-72" />
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-[1.4rem]" />)}
            </div>
            <Skeleton className="h-80 rounded-[1.4rem]" />
        </div>
    );
}
