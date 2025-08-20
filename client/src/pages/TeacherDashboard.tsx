import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import Layout from "@/components/Layout";
import UploadModal from "@/components/UploadModal";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Upload, Eye, BarChart, Settings, FileText, Download, Users, Edit, Trash2 } from "lucide-react";

export default function TeacherDashboard() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [filters, setFilters] = useState({
    page: 1,
    type: ""
  });

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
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
  }, [isAuthenticated, isLoading, toast]);

  const { data: myResources, isLoading: resourcesLoading } = useQuery({
    queryKey: ["/api/resources/my", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append("page", filters.page.toString());
      params.append("limit", "10");
      if (filters.type) params.append("type", filters.type);

      const response = await fetch(`/api/resources/my?${params}`);
      if (!response.ok) throw new Error(`${response.status}: ${response.statusText}`);
      return response.json();
    },
    enabled: isAuthenticated && (user?.role === 'teacher' || user?.role === 'admin'),
  });

  const { data: userStats } = useQuery<{
    totalResources: number;
    totalViews: number;
    totalDownloads: number;
    totalAccessed: number;
  }>({
    queryKey: ["/api/user/stats"],
    enabled: isAuthenticated && (user?.role === 'teacher' || user?.role === 'admin'),
  });

  const deleteResourceMutation = useMutation({
    mutationFn: async (resourceId: string) => {
      await apiRequest("DELETE", `/api/resources/${resourceId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/resources/my"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/stats"] });
      toast({
        title: "Éxito",
        description: "Recurso eliminado correctamente",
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
        description: "No se pudo eliminar el recurso",
        variant: "destructive",
      });
    },
  });

  if (isLoading || !isAuthenticated || user?.role !== 'teacher') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-secondary"></div>
      </div>
    );
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'pdf':
        return <FileText className="text-red-600" size={20} />;
      case 'video':
        return <FileText className="text-red-600" size={20} />;
      case 'presentation':
        return <FileText className="text-purple-600" size={20} />;
      default:
        return <FileText className="text-green-600" size={20} />;
    }
  };

  const getTypeBadge = (type: string) => {
    const colors = {
      pdf: "bg-red-100 text-red-800",
      video: "bg-red-100 text-red-800",
      presentation: "bg-purple-100 text-purple-800",
      article: "bg-green-100 text-green-800"
    };
    
    return (
      <Badge className={`${colors[type as keyof typeof colors] || colors.article} text-xs px-2 py-1 rounded-full`}>
        {type.toUpperCase()}
      </Badge>
    );
  };

  const getCategoryLabel = (category: string) => {
    const labels = {
      mathematics: "Matemáticas",
      history: "Historia",
      programming: "Programación",
      sciences: "Ciencias",
      literature: "Literatura"
    };
    return labels[category as keyof typeof labels] || category;
  };

  const isAdmin = user?.role === 'admin';
  const isTeacher = user?.role === 'teacher';
  
  return (
    <Layout isTeacher={isTeacher} isAdmin={isAdmin}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-neutral mb-2">
            {isAdmin ? 'Panel de Administración' : 'Dashboard Docente'}
          </h1>
          <p className="text-gray-600">
            {isAdmin ? 'Gestiona y administra todos los recursos educativos' : 'Gestiona tus recursos educativos'}
          </p>
        </div>

        {/* Admin Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-secondary rounded-lg flex items-center justify-center">
                  <Upload className="text-white" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Mis Recursos</p>
                  <p className="text-2xl font-bold text-neutral">
                    {userStats?.totalResources || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                  <Eye className="text-white" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Vistas</p>
                  <p className="text-2xl font-bold text-neutral">
                    {userStats?.totalViews || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-yellow-500 rounded-lg flex items-center justify-center">
                  <Download className="text-white" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Descargas</p>
                  <p className="text-2xl font-bold text-neutral">
                    {userStats?.totalDownloads || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center">
                  <Users className="text-white" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Estudiantes</p>
                  <p className="text-2xl font-bold text-neutral">189</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <h2 className="text-xl font-semibold text-neutral mb-4">Acciones Rápidas</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={() => setShowUploadModal(true)}
                className="flex items-center p-4 border border-dashed border-gray-300 rounded-lg hover:border-secondary hover:bg-green-50 transition-colors"
              >
                <div className="w-10 h-10 bg-secondary rounded-lg flex items-center justify-center mr-4">
                  <Upload className="text-white" size={20} />
                </div>
                <div className="text-left">
                  <h3 className="font-medium text-neutral">Subir Nuevo Recurso</h3>
                  <p className="text-sm text-gray-600">Añade PDF, videos o presentaciones</p>
                </div>
              </button>
              
              <button className="flex items-center p-4 border border-dashed border-gray-300 rounded-lg hover:border-primary hover:bg-blue-50 transition-colors">
                <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center mr-4">
                  <BarChart className="text-white" size={20} />
                </div>
                <div className="text-left">
                  <h3 className="font-medium text-neutral">Ver Estadísticas</h3>
                  <p className="text-sm text-gray-600">Análisis de uso y descargas</p>
                </div>
              </button>
              
              <button className="flex items-center p-4 border border-dashed border-gray-300 rounded-lg hover:border-yellow-500 hover:bg-yellow-50 transition-colors">
                <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center mr-4">
                  <Settings className="text-white" size={20} />
                </div>
                <div className="text-left">
                  <h3 className="font-medium text-neutral">Configuración</h3>
                  <p className="text-sm text-gray-600">Categorías y permisos</p>
                </div>
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Resource Management Table */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-neutral">Gestión de Recursos</h2>
              <Button
                onClick={() => setShowUploadModal(true)}
                className="bg-secondary text-white hover:bg-green-700"
              >
                <Upload className="mr-2" size={16} />
                Subir Recurso
              </Button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Recurso</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Tipo</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Categoría</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Fecha</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Vistas</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {resourcesLoading ? (
                    [...Array(5)].map((_, i) => (
                      <tr key={i} className="border-b">
                        <td className="py-4 px-4">
                          <div className="animate-pulse flex items-center space-x-3">
                            <div className="w-10 h-10 bg-gray-200 rounded-lg"></div>
                            <div className="space-y-2">
                              <div className="h-4 bg-gray-200 rounded w-32"></div>
                              <div className="h-3 bg-gray-200 rounded w-20"></div>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4"><div className="h-6 bg-gray-200 rounded w-16"></div></td>
                        <td className="py-4 px-4"><div className="h-4 bg-gray-200 rounded w-24"></div></td>
                        <td className="py-4 px-4"><div className="h-4 bg-gray-200 rounded w-20"></div></td>
                        <td className="py-4 px-4"><div className="h-4 bg-gray-200 rounded w-12"></div></td>
                        <td className="py-4 px-4"><div className="h-8 bg-gray-200 rounded w-24"></div></td>
                      </tr>
                    ))
                  ) : myResources?.resources.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-gray-500">
                        No has subido ningún recurso aún.{" "}
                        <button
                          onClick={() => setShowUploadModal(true)}
                          className="text-secondary hover:underline"
                        >
                          Sube tu primer recurso
                        </button>
                      </td>
                    </tr>
                  ) : (
                    myResources?.resources.map((resource: any) => (
                      <tr key={resource.id} className="border-b hover:bg-gray-50">
                        <td className="py-4 px-4">
                          <div className="flex items-center space-x-3">
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                              resource.type === 'pdf' ? 'bg-red-100' :
                              resource.type === 'video' ? 'bg-red-100' :
                              resource.type === 'presentation' ? 'bg-purple-100' :
                              'bg-green-100'
                            }`}>
                              {getTypeIcon(resource.type)}
                            </div>
                            <div>
                              <h4 className="font-medium text-neutral">{resource.title}</h4>
                              <p className="text-sm text-gray-600">
                                {resource.fileSize ? `${(resource.fileSize / 1024 / 1024).toFixed(1)} MB` : 'N/A'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          {getTypeBadge(resource.type)}
                        </td>
                        <td className="py-4 px-4">
                          <span className="text-sm text-gray-600">
                            {getCategoryLabel(resource.category)}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <span className="text-sm text-gray-600">
                            {new Date(resource.createdAt).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <span className="text-sm font-medium text-neutral">
                            {resource.viewCount}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center space-x-2">
                            <Button variant="ghost" size="sm" className="text-primary hover:bg-blue-50">
                              <Eye size={16} />
                            </Button>
                            <Button variant="ghost" size="sm" className="text-yellow-600 hover:bg-yellow-50">
                              <Edit size={16} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-600 hover:bg-red-50"
                              onClick={() => deleteResourceMutation.mutate(resource.id)}
                              disabled={deleteResourceMutation.isPending}
                            >
                              <Trash2 size={16} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {myResources && myResources.totalPages > 1 && (
              <div className="flex items-center justify-between mt-4">
                <div className="flex items-center text-sm text-gray-600">
                  Página {filters.page} de {myResources.totalPages}
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    disabled={filters.page <= 1}
                    onClick={() => setFilters(prev => ({ ...prev, page: prev.page - 1 }))}
                  >
                    Anterior
                  </Button>
                  <Button
                    variant="outline"
                    disabled={filters.page >= myResources.totalPages}
                    onClick={() => setFilters(prev => ({ ...prev, page: prev.page + 1 }))}
                  >
                    Siguiente
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <UploadModal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
      />
    </Layout>
  );
}
