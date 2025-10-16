import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { AlertTriangle, CheckCircle2, HelpCircle, XCircle } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";

interface RecognitionBadgeProps {
  confidence?: number;
  strategy?: string;
  detail?: string | null;
  exclusionReason?: string | null;
  requiresDisambiguation?: boolean;
  isMatched: boolean;
}

export function RecognitionBadge({
  confidence = 0,
  strategy = 'unrecognized',
  detail,
  exclusionReason,
  requiresDisambiguation = false,
  isMatched
}: RecognitionBadgeProps) {
  const { currentLanguage } = useLanguage();
  
  // Excluded items
  if (exclusionReason) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>
            <Badge variant="outline" className="gap-1 border-red-400 text-red-700">
              <XCircle className="h-3 w-3" />
              {currentLanguage === 'it' ? 'Escluso dal calcolo' : 'Excluded from calculation'}
            </Badge>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="font-semibold">{currentLanguage === 'it' ? 'Escluso dal calcolo CO₂' : 'Excluded from CO₂ calculation'}</p>
            <p className="text-sm">{exclusionReason}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }
  
  // Unrecognized
  if (!isMatched) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>
            <Badge variant="outline" className="gap-1 border-orange-400 text-orange-700">
              <HelpCircle className="h-3 w-3" />
              {currentLanguage === 'it' ? 'Non riconosciuto' : 'Unrecognized'}
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <p className="text-sm">
              {currentLanguage === 'it' 
                ? 'Tipo di coltura non riconosciuto - richiede assegnazione manuale' 
                : 'Crop type not recognized - needs manual assignment'}
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }
  
  // Requires disambiguation
  if (requiresDisambiguation) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>
            <Badge variant="outline" className="gap-1 border-amber-400 text-amber-700">
              <AlertTriangle className="h-3 w-3" />
              {Math.round(confidence * 100)}%
            </Badge>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="font-semibold">{currentLanguage === 'it' ? 'Richiede Verifica' : 'Needs Review'}</p>
            <p className="text-sm">
              {detail || (currentLanguage === 'it' 
                ? 'Tipo di coltura ambiguo - verificare' 
                : 'Ambiguous crop type - please verify')}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {currentLanguage === 'it' ? 'Strategia' : 'Strategy'}: {strategy}
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }
  
  // Manual confirmation (100% confidence with manual_confirmed strategy)
  if (strategy === 'manual_confirmed') {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>
            <Badge variant="outline" className="gap-1 border-emerald-500 text-emerald-700 bg-emerald-50">
              <CheckCircle2 className="h-3 w-3" />
              {currentLanguage === 'it' ? 'Verificato' : 'Verified'}
            </Badge>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="font-semibold">{currentLanguage === 'it' ? 'Verificato Manualmente' : 'Manually Verified'}</p>
            <p className="text-sm">
              {currentLanguage === 'it' ? 'Utente ha confermato questa corrispondenza' : 'User confirmed this match'}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {currentLanguage === 'it' ? 'Confidenza' : 'Confidence'}: 100%
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }
  
  // High confidence match (≥90%)
  if (confidence >= 0.9) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>
            <Badge variant="outline" className="gap-1 border-emerald-400 text-emerald-700">
              <CheckCircle2 className="h-3 w-3" />
              {Math.round(confidence * 100)}%
            </Badge>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="font-semibold">
              {currentLanguage === 'it' ? 'Corrispondenza Alta Confidenza' : 'High Confidence Match'}
            </p>
            {detail && <p className="text-sm">{detail}</p>}
            <p className="text-xs text-gray-500 mt-1">
              {currentLanguage === 'it' ? 'Strategia' : 'Strategy'}: {strategy}
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }
  
  // Medium confidence (70-89%)
  if (confidence >= 0.7) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>
            <Badge variant="outline" className="gap-1 border-blue-400 text-blue-700">
              <CheckCircle2 className="h-3 w-3" />
              {Math.round(confidence * 100)}%
            </Badge>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="font-semibold">
              {currentLanguage === 'it' ? 'Buona Corrispondenza' : 'Good Match'}
            </p>
            {detail && <p className="text-sm">{detail}</p>}
            <p className="text-xs text-gray-500 mt-1">
              {currentLanguage === 'it' ? 'Strategia' : 'Strategy'}: {strategy}
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }
  
  // Low confidence (<70%)
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>
          <Badge variant="outline" className="gap-1 border-yellow-400 text-yellow-700">
            <AlertTriangle className="h-3 w-3" />
            {Math.round(confidence * 100)}%
          </Badge>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs">
          <p className="font-semibold">
            {currentLanguage === 'it' ? 'Bassa Confidenza - Verificare' : 'Low Confidence - Verify'}
          </p>
          {detail && <p className="text-sm">{detail}</p>}
          <p className="text-xs text-gray-500 mt-1">
            {currentLanguage === 'it' ? 'Strategia' : 'Strategy'}: {strategy}
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
