import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, ArrowRight } from "lucide-react";

interface ArbitrageOpportunity {
  kalshiMarket: any;
  polymarketMarket: any;
  similarityScore: number;
  priceDifference: number;
  arbitragePercentage: number;
  direction: {
    buyOn: string;
    sellOn: string;
    expectedProfit: number;
  };
}

interface ArbitrageCardProps {
  opportunity: ArbitrageOpportunity;
}

export default function ArbitrageCard({ opportunity }: ArbitrageCardProps) {
  return (
    <Card className="bg-gradient-to-br from-slate-800 to-slate-900 border-slate-700 hover:border-slate-600 transition-all overflow-hidden">
      <div className="p-4 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-white text-sm leading-tight line-clamp-2">
              {opportunity.kalshiMarket.title}
            </h3>
          </div>
          <div className="flex items-center gap-1 bg-green-500/20 px-2 py-1 rounded">
            <TrendingUp className="w-4 h-4 text-green-300" />
            <span className="text-green-300 font-bold text-sm">{opportunity.arbitragePercentage.toFixed(1)}%</span>
          </div>
        </div>

        {/* Platform Comparison */}
        <div className="bg-slate-900/50 rounded-lg p-3 space-y-2">
          <div className="text-xs text-slate-400 font-semibold uppercase">Price Comparison</div>
          
          <div className="flex items-center justify-between gap-2">
            <div className="flex-1">
              <div className="text-xs text-slate-500 mb-1">Kalshi</div>
              <div className="text-lg font-bold text-blue-300">
                ${parseFloat(opportunity.kalshiMarket.price || "0.5").toFixed(2)}
              </div>
            </div>
            
            <ArrowRight className="w-5 h-5 text-slate-500" />
            
            <div className="flex-1 text-right">
              <div className="text-xs text-slate-500 mb-1">Polymarket</div>
              <div className="text-lg font-bold text-purple-300">
                ${parseFloat(opportunity.polymarketMarket.price || "0.5").toFixed(2)}
              </div>
            </div>
          </div>
        </div>

        {/* Trading Direction */}
        <div className="bg-slate-900/50 rounded-lg p-3 space-y-2">
          <div className="text-xs text-slate-400 font-semibold uppercase">Trading Strategy</div>
          
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge className="bg-green-500/20 text-green-300 text-xs">BUY</Badge>
              <span className="text-sm text-white font-semibold">{opportunity.direction.buyOn}</span>
            </div>
            <div className="flex items-center gap-2 ml-4">
              <ArrowRight className="w-3 h-3 text-slate-500" />
            </div>
            <div className="flex items-center gap-2">
              <Badge className="bg-red-500/20 text-red-300 text-xs">SELL</Badge>
              <span className="text-sm text-white font-semibold">{opportunity.direction.sellOn}</span>
            </div>
          </div>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-slate-900/30 rounded p-2">
            <div className="text-slate-500">Similarity</div>
            <div className="text-white font-semibold">{(opportunity.similarityScore * 100).toFixed(0)}%</div>
          </div>
          <div className="bg-slate-900/30 rounded p-2">
            <div className="text-slate-500">Price Diff</div>
            <div className="text-white font-semibold">${opportunity.priceDifference.toFixed(2)}</div>
          </div>
        </div>
      </div>
    </Card>
  );
}
