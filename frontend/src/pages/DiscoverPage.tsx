import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/PageHeader";
import { SearchInput } from "@/components/SearchInput";
import { FilterDropdown } from "@/components/FilterDropdown";
import { FounderCard } from "@/components/FounderCard";
import { EmptyState } from "@/components/EmptyState";
import { useToast } from "@/components/ToastProvider";

const INDUSTRIES = [
  "All",
  "Artificial Intelligence",
  "SaaS",
  "Fintech",
  "Healthtech",
  "Developer Tools",
  "E-commerce",
];

const LOCATIONS = [
  "All",
  "Bengaluru",
  "Mumbai",
  "Chennai",
  "Hyderabad",
  "Gurugram",
];

export function DiscoverPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [industry, setIndustry] = useState("All");
  const [location, setLocation] = useState("All");
  const [minScore, setMinScore] = useState(0);
  const [savedOnly, setSavedOnly] = useState(false);
  const [sortBy, setSortBy] = useState("relevance");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["matches", search, industry, minScore, savedOnly, sortBy, page],
    queryFn: () =>
      api.getMatchResults({
        search: search || undefined,
        industry,
        min_score: minScore,
        saved_only: savedOnly,
        sort_by: sortBy,
        page,
        page_size: location === "All" ? 10 : 50,
      }),
  });

  const discoverMutation = useMutation({
    mutationFn: () => api.discoverMatches(),
    onSuccess: () => {
      setPage(1);
      queryClient.invalidateQueries({ queryKey: ["matches"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      toast({
        title: "Recommendations refreshed",
        description: "Founders are ranked according to your latest profile.",
      });
    },
    onError: (err) => {
      toast({
        title: "Could not refresh recommendations",
        description: err instanceof Error ? err.message : "Please try again.",
        type: "error",
      });
    },
  });

  const toggleSaveMutation = useMutation({
    mutationFn: ({ founderId, isSaved }: { founderId: number; isSaved: boolean }) =>
      isSaved ? api.unsaveFounder(founderId) : api.saveFounder(founderId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["matches"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      toast({
        title: res.saved ? "Founder saved" : "Removed from saved",
        type: "info",
      });
    },
    onError: (err) => {
      toast({
        title: "Action failed",
        description: err instanceof Error ? err.message : "Please try again.",
        type: "error",
      });
    },
  });

  const displayedItems = useMemo(() => {
    const raw = data?.items || [];
    if (location === "All") return raw;
    return raw.filter((item) =>
      (item.headquarters || "").toLowerCase().includes(location.toLowerCase())
    );
  }, [data?.items, location]);

  const totalPages =
    location === "All" ? Math.max(1, Math.ceil((data?.total ?? 0) / 10)) : 1;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Discover Founders"
        description="Personalized founder recommendations tailored to your skills, projects, experience, and career interests."
        actions={
          <Button
            onClick={() => discoverMutation.mutate()}
            disabled={discoverMutation.isPending}
          >
            <Sparkles className="h-4 w-4" />
            {discoverMutation.isPending
              ? "Updating..."
              : "Refresh Recommendations"}
          </Button>
        }
      />

      {/* Filter Bar */}
      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <SearchInput
              className="lg:col-span-2"
              placeholder="Search founder, company, or focus..."
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
            />

            <FilterDropdown
              ariaLabel="Filter by industry"
              value={industry}
              onChange={(val) => {
                setIndustry(val);
                setPage(1);
              }}
              options={INDUSTRIES.map((ind) => ({
                label: ind === "All" ? "All Industries" : ind,
                value: ind,
              }))}
            />

            <FilterDropdown
              ariaLabel="Filter by location"
              value={location}
              onChange={(val) => {
                setLocation(val);
                setPage(1);
              }}
              options={LOCATIONS.map((loc) => ({
                label: loc === "All" ? "All Locations" : loc,
                value: loc,
              }))}
            />

            <FilterDropdown
              ariaLabel="Filter by alignment"
              value={minScore}
              onChange={(val) => {
                setMinScore(Number(val));
                setPage(1);
              }}
              options={[
                { label: "All Alignment Levels", value: 0 },
                { label: "30%+ Relevant", value: 30 },
                { label: "50%+ Good Alignment", value: 50 },
                { label: "75%+ Strong Alignment", value: 75 },
              ]}
            />

            <div className="flex items-center gap-2">
              <FilterDropdown
                ariaLabel="Sort recommendations"
                value={sortBy}
                onChange={setSortBy}
                options={[
                  { label: "Sort: Relevance", value: "relevance" },
                  { label: "Sort: Founder", value: "name" },
                  { label: "Sort: Company", value: "startup" },
                ]}
              />
              <Button
                type="button"
                variant={savedOnly ? "default" : "outline"}
                size="icon"
                className="shrink-0"
                title="Show saved founders only"
                aria-label="Toggle saved founders filter"
                onClick={() => {
                  setSavedOnly(!savedOnly);
                  setPage(1);
                }}
              >
                <Bookmark className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {INDUSTRIES.map((ind) => (
              <button
                key={ind}
                type="button"
                onClick={() => {
                  setIndustry(ind);
                  setPage(1);
                }}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  industry === ind
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
                }`}
              >
                {ind}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Recommendations List */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-52 w-full rounded-xl" />
          ))}
        </div>
      ) : displayedItems.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No founder recommendations found"
          description="Generate personalized recommendations from your profile, or adjust your search, industry, and location filters."
          action={
            <Button onClick={() => discoverMutation.mutate()}>
              Generate Recommendations
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span className="tabular-nums">
              {location === "All"
                ? `Showing ${(page - 1) * 10 + 1}–${Math.min(
                    page * 10,
                    data?.total ?? 0
                  )} of ${data?.total ?? 0} founders`
                : `Showing ${displayedItems.length} founders in ${location}`}
            </span>
            <span>Ordered by relevance</span>
          </div>

          {displayedItems.map((match) => (
            <FounderCard
              key={match.founder_id}
              match={match}
              saving={toggleSaveMutation.isPending}
              onToggleSave={(founderId, isSaved) =>
                toggleSaveMutation.mutate({ founderId, isSaved })
              }
            />
          ))}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </Button>
              <span className="text-xs font-medium text-slate-600 tabular-nums">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
