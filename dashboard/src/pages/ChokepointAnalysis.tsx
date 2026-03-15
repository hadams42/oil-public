import { useState } from "react";
import { Anchor, ChevronDown, ChevronUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InfoTip } from "@/components/shared/InfoTip";
import { ChokepointSankey } from "@/components/charts/ChokepointSankey";
import { LikelihoodBadge } from "@/components/shared/LikelihoodBadge";
import { fmtNumber, fmtPct } from "@/lib/format";
import { chokepoints, scenarios } from "@/data";

function linkedScenarios(cpName: string) {
  return scenarios.filter((s) => s.affected_chokepoints.includes(cpName));
}

export default function ChokepointAnalysis() {
  return (
    <div className="space-y-6">
      <section>
        <h2 className="mb-3 text-sm font-semibold">Chokepoint Profiles</h2>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {chokepoints.profiles.map((cp) => (
            <ChokepointCard key={cp.name} profile={cp} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold">
          <InfoTip term="chokepointDependency">Consumer Chokepoint Dependency</InfoTip>
        </h2>
        <ChokepointSankey />
      </section>
    </div>
  );
}

function ChokepointCard({ profile }: { profile: (typeof chokepoints.profiles)[0] }) {
  const [expanded, setExpanded] = useState(false);
  const linked = linkedScenarios(profile.name);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Anchor className="h-4 w-4 text-muted-foreground" />
          {profile.name}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-xs">
        <div className="flex justify-between">
          <span className="text-muted-foreground">
            <InfoTip term="throughput" side="right">Throughput</InfoTip>
          </span>
          <span className="font-medium">{fmtNumber(profile.throughput_mbd)} mbd</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">
            <InfoTip term="seaborneShare" side="right">Seaborne Share</InfoTip>
          </span>
          <span className="font-medium">{fmtPct(profile.share_of_seaborne_pct, 0)}</span>
        </div>
        {profile.alternative_route && (
          <div>
            <span className="text-muted-foreground">Alternative: </span>
            <span>{profile.alternative_route}</span>
            {profile.alternative_added_days && (
              <span className="text-muted-foreground"> (+{profile.alternative_added_days}d)</span>
            )}
          </div>
        )}

        {/* Linked scenarios */}
        {linked.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            {linked.map((s) => (
              <span key={s.id} className="inline-flex items-center gap-1">
                <LikelihoodBadge
                  tier={s.likelihood_tier}
                  rationale={s.likelihood_rationale}
                  updatedAt={s.likelihood_updated_at}
                />
                <span className="text-[10px] text-muted-foreground">{s.name}</span>
              </span>
            ))}
          </div>
        )}

        {/* Disruption history */}
        {profile.recent_disruptions.length > 0 && (
          <div>
            <button
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1 text-muted-foreground hover:text-foreground"
            >
              {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              Disruption History ({profile.recent_disruptions.length})
            </button>
            {expanded && (
              <ul className="mt-1 space-y-0.5 pl-4 text-muted-foreground">
                {profile.recent_disruptions.map((d, i) => (
                  <li key={i} className="list-disc">{d}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
