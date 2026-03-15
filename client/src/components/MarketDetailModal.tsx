import { Market } from "@shared/types";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

interface MarketDetailModalProps {
  market: Market;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function MarketDetailModal({ market, open, onOpenChange }: MarketDetailModalProps) {
  const priceNum = parseFloat(market.price || "0.5");
  const pricePercent = Math.round(priceNum * 100);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-white">{market.title}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Platform & Status */}
          <div className="flex gap-2">
            <Badge className={market.platform === "kalshi" ? "bg-blue-500/20 text-blue-300" : "bg-purple-500/20 text-purple-300"}>
              {market.platform === "kalshi" ? "Kalshi" : "Polymarket"}
            </Badge>
            <Badge className={
              market.status === "open" ? "bg-green-500/20 text-green-300" :
              market.status === "closed" ? "bg-gray-500/20 text-gray-300" :
              market.status === "settled" ? "bg-yellow-500/20 text-yellow-300" :
              "bg-orange-500/20 text-orange-300"
            }>
              {market.status}
            </Badge>
          </div>

          {/* Description */}
          {market.description && (
            <div>
              <h3 className="text-sm font-semibold text-slate-300 mb-2">Description</h3>
              <p className="text-slate-400 text-sm">{market.description}</p>
            </div>
          )}

          {/* Price Information */}
          <div className="bg-slate-900/50 rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-300">Price Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-xs text-slate-500">Current Price</div>
                <div className="text-2xl font-bold text-white">${priceNum.toFixed(2)}</div>
                <div className="text-sm text-slate-400">{pricePercent}% probability</div>
              </div>

              {market.yesBid && market.yesAsk && (
                <div>
                  <div className="text-xs text-slate-500 mb-2">Bid/Ask Spread</div>
                  <div className="space-y-1">
                    <div className="text-sm">
                      <span className="text-slate-400">Bid: </span>
                      <span className="text-green-300 font-semibold">${market.yesBid}</span>
                    </div>
                    <div className="text-sm">
                      <span className="text-slate-400">Ask: </span>
                      <span className="text-red-300 font-semibold">${market.yesAsk}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Market Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-slate-900/50 rounded-lg p-3">
              <div className="text-xs text-slate-500 mb-1">Volume 24h</div>
              <div className="text-lg font-semibold text-white">{market.volume24h || "N/A"}</div>
            </div>
            <div className="bg-slate-900/50 rounded-lg p-3">
              <div className="text-xs text-slate-500 mb-1">Open Interest</div>
              <div className="text-lg font-semibold text-white">{market.openInterest || "N/A"}</div>
            </div>
            <div className="bg-slate-900/50 rounded-lg p-3">
              <div className="text-xs text-slate-500 mb-1">Category</div>
              <div className="text-lg font-semibold text-white">{market.category || "General"}</div>
            </div>
          </div>

          {/* Tags */}
          {market.tags && (
            <div>
              <h3 className="text-sm font-semibold text-slate-300 mb-2">Tags</h3>
              <div className="flex flex-wrap gap-2">
                {market.tags.split(",").map((tag, idx) => (
                  <Badge key={idx} variant="secondary" className="bg-slate-700 text-slate-200">
                    {tag.trim()}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Expiration */}
          {market.expirationTime && (
            <div className="bg-slate-900/50 rounded-lg p-3">
              <div className="text-xs text-slate-500 mb-1">Expiration</div>
              <div className="text-sm text-white">
                {format(new Date(market.expirationTime), "PPP p")}
              </div>
            </div>
          )}

          {/* External ID */}
          <div className="text-xs text-slate-500 pt-2 border-t border-slate-700">
            ID: {market.externalId}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
