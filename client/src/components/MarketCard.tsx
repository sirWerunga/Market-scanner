import { Market } from "@shared/types";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink } from "lucide-react";
import { useState } from "react";
import MarketDetailModal from "./MarketDetailModal";

interface MarketCardProps {
  market: Market;
}

export default function MarketCard({ market }: MarketCardProps) {
  const [showDetail, setShowDetail] = useState(false);

  const platformColor = market.platform === "kalshi" ? "bg-blue-500/20 text-blue-300" : "bg-purple-500/20 text-purple-300";
  const statusColorMap: Record<string, string> = {
    open: "bg-green-500/20 text-green-300",
    closed: "bg-gray-500/20 text-gray-300",
    settled: "bg-yellow-500/20 text-yellow-300",
    paused: "bg-orange-500/20 text-orange-300",
  };
  const statusColor = statusColorMap[market.status as string] || "bg-slate-500/20 text-slate-300";

  const priceNum = parseFloat(market.price || "0.5");
  const pricePercent = Math.round(priceNum * 100);

  return (
    <>
      <Card
        className="bg-slate-800 border-slate-700 hover:border-slate-600 transition-all cursor-pointer overflow-hidden group"
        onClick={() => setShowDetail(true)}
      >
        <div className="p-4 space-y-3">
          {/* Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-white text-sm leading-tight line-clamp-2 group-hover:text-blue-300 transition-colors">
                {market.title}
              </h3>
            </div>
            <Badge className={platformColor} variant="outline">
              {market.platform === "kalshi" ? "KSH" : "PM"}
            </Badge>
          </div>

          {/* Price Display */}
          <div className="bg-slate-900/50 rounded-lg p-3 space-y-1">
            <div className="text-xs text-slate-400">Current Price</div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-white">${priceNum.toFixed(2)}</span>
              <span className="text-sm text-slate-400">{pricePercent}%</span>
            </div>
            {market.yesBid && market.yesAsk && (
              <div className="text-xs text-slate-500 pt-1">
                Bid: ${market.yesBid} | Ask: ${market.yesAsk}
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-slate-900/30 rounded p-2">
              <div className="text-slate-400">Volume 24h</div>
              <div className="text-white font-semibold">{market.volume24h || "N/A"}</div>
            </div>
            <div className="bg-slate-900/30 rounded p-2">
              <div className="text-slate-400">Status</div>
              <Badge className={statusColor} variant="outline">
                {market.status}
              </Badge>
            </div>
          </div>

          {/* Category */}
          {market.category && (
            <div className="flex flex-wrap gap-1">
              <Badge variant="secondary" className="bg-slate-700 text-slate-200 text-xs">
                {market.category}
              </Badge>
            </div>
          )}

          {/* Footer */}
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-slate-300 hover:text-white hover:bg-slate-700"
            onClick={(e) => {
              e.stopPropagation();
              setShowDetail(true);
            }}
          >
            <ExternalLink className="w-4 h-4 mr-2" />
            View Details
          </Button>
        </div>
      </Card>

      {/* Detail Modal */}
      <MarketDetailModal market={market} open={showDetail} onOpenChange={setShowDetail} />
    </>
  );
}
