import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, Play, Code, BookOpen, Eye, Bookmark, Download } from "lucide-react";

interface ResourceCardProps {
  resource: {
    id: string;
    title: string;
    description: string;
    type: string;
    category: string;
    fileName: string;
    fileSize: number;
    authorId: string;
    viewCount: number;
    downloadCount: number;
    createdAt: string;
  };
}

export default function ResourceCard({ resource }: ResourceCardProps) {
  const { toast } = useToast();

  const downloadMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/resources/${resource.id}/download`);
      if (!response.ok) throw new Error(`${response.status}: ${response.statusText}`);
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = resource.fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/resources"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/history"] });
      toast({
        title: "Descarga iniciada",
        description: "El archivo se está descargando",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "No se pudo descargar el recurso",
        variant: "destructive",
      });
    },
  });

  const viewMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("GET", `/api/resources/${resource.id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/resources"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/history"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
    },
  });

  const getTypeIcon = () => {
    switch (resource.type) {
      case 'pdf':
        return <FileText className="text-red-600" size={24} />;
      case 'video':
        return <Play className="text-red-600" size={24} />;
      case 'presentation':
        return <FileText className="text-purple-600" size={24} />;
      case 'article':
        return <Code className="text-green-600" size={24} />;
      default:
        return <BookOpen className="text-blue-600" size={24} />;
    }
  };

  const getTypeBadge = () => {
    const colors = {
      pdf: "bg-red-100 text-red-800",
      video: "bg-red-100 text-red-800",
      presentation: "bg-purple-100 text-purple-800",
      article: "bg-green-100 text-green-800"
    };
    
    return (
      <Badge className={`${colors[resource.type as keyof typeof colors] || colors.article} text-xs px-2 py-1 rounded-full`}>
        {resource.type.toUpperCase()}
      </Badge>
    );
  };

  const getCategoryLabel = () => {
    const labels = {
      mathematics: "Matemáticas",
      history: "Historia",
      programming: "Programación",
      sciences: "Ciencias",
      literature: "Literatura"
    };
    return labels[resource.category as keyof typeof labels] || resource.category;
  };

  const getTypeIconBg = () => {
    switch (resource.type) {
      case 'pdf':
        return 'bg-red-100';
      case 'video':
        return 'bg-red-100';
      case 'presentation':
        return 'bg-purple-100';
      case 'article':
        return 'bg-green-100';
      default:
        return 'bg-blue-100';
    }
  };

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className={`w-12 h-12 ${getTypeIconBg()} rounded-lg flex items-center justify-center`}>
            {getTypeIcon()}
          </div>
          {getTypeBadge()}
        </div>
        
        <h3 className="text-lg font-semibold text-neutral mb-2">{resource.title}</h3>
        <p className="text-gray-600 text-sm mb-3 line-clamp-2">{resource.description}</p>
        
        <div className="flex items-center text-sm text-gray-500 mb-4">
          <span>{getCategoryLabel()}</span>
          <span className="mx-2">•</span>
          <span>{resource.viewCount} vistas</span>
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => viewMutation.mutate()}
              className="text-gray-400 hover:text-primary p-1"
              disabled={viewMutation.isPending}
            >
              <Eye size={16} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-gray-400 hover:text-yellow-500 p-1"
            >
              <Bookmark size={16} />
            </Button>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              onClick={() => downloadMutation.mutate()}
              disabled={downloadMutation.isPending}
              className="bg-primary text-white text-sm hover:bg-blue-700 transition-colors"
              size="sm"
            >
              <Download className="mr-1" size={14} />
              {downloadMutation.isPending ? "Descargando..." : "Descargar"}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
