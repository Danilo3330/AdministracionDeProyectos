import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import Layout from "@/components/Layout";
import ResourceCard from "@/components/ResourceCard";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { isUnauthorizedError } from "@/lib/authUtils";
import { FileText, Eye, Bookmark, Download, Search } from "lucide-react";

export default function Home() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const [filters, setFilters] = useState({
    category: "",
    type: "",
    search: "",
    page: 1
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

  const { data: resourcesData, isLoading: resourcesLoading } = useQuery({
    queryKey: ["/api/resources", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.category) params.append("category", filters.category);
      if (filters.type) params.append("type", filters.type);
      if (filters.search) params.append("search", filters.search);
      params.append("page", filters.page.toString());
      params.append("limit", "12");

      const response = await fetch(`/api/resources?${params}`);
      if (!response.ok) throw new Error(`${response.status}: ${response.statusText}`);
      return response.json();
    },
    enabled: isAuthenticated,
  });

  const { data: userStats } = useQuery<{
    totalResources: number;
    totalViews: number;
    totalDownloads: number;
    totalAccessed: number;
  }>({
    queryKey: ["/api/user/stats"],
    enabled: isAuthenticated,
  });

  const { data: userHistory } = useQuery<Array<{
    id: string;
    accessType: string;
    accessedAt: string;
    resource: {
      id: string;
      title: string;
      type: string;
    };
  }>>({
    queryKey: ["/api/user/history"],
    enabled: isAuthenticated,
  });

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setFilters(prev => ({ ...prev, page: 1 }));
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-neutral mb-2">
                Bienvenido, {user?.firstName || "Estudiante"}
              </h1>
              <p className="text-gray-600">Explora y accede a todos los recursos educativos disponibles</p>
            </div>
            {!user?.role && (
              <Button
                onClick={() => {
                  fetch('/api/auth/user/make-admin', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' }
                  }).then((response) => {
                    if (response.ok) {
                      window.location.reload();
                      toast({
                        title: "Éxito",
                        description: "Te has convertido en el administrador principal",
                      });
                    } else {
                      toast({
                        title: "Error", 
                        description: "Ya existe un administrador",
                        variant: "destructive"
                      });
                    }
                  });
                }}
                className="bg-red-600 text-white hover:bg-red-700"
              >
                Convertirme en Administrador
              </Button>
            )}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center">
                  <FileText className="text-white" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Recursos</p>
                  <p className="text-2xl font-bold text-neutral">
                    {resourcesData?.total || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-secondary rounded-lg flex items-center justify-center">
                  <Eye className="text-white" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Recursos Visitados</p>
                  <p className="text-2xl font-bold text-neutral">
                    {userStats?.totalAccessed || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-yellow-500 rounded-lg flex items-center justify-center">
                  <Bookmark className="text-white" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Favoritos</p>
                  <p className="text-2xl font-bold text-neutral">0</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center">
                  <Download className="text-white" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Descargas</p>
                  <p className="text-2xl font-bold text-neutral">
                    {userHistory?.filter((h: any) => h.accessType === 'download').length || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <h2 className="text-xl font-semibold text-neutral mb-4">Filtros y Búsqueda</h2>
            <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Select value={filters.category} onValueChange={(value) => setFilters(prev => ({ ...prev, category: value === 'all' ? '' : value, page: 1 }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Todas las categorías" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las categorías</SelectItem>
                  <SelectItem value="mathematics">Matemáticas</SelectItem>
                  <SelectItem value="history">Historia</SelectItem>
                  <SelectItem value="programming">Programación</SelectItem>
                  <SelectItem value="sciences">Ciencias</SelectItem>
                  <SelectItem value="literature">Literatura</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filters.type} onValueChange={(value) => setFilters(prev => ({ ...prev, type: value === 'all' ? '' : value, page: 1 }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos los tipos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los tipos</SelectItem>
                  <SelectItem value="pdf">PDF</SelectItem>
                  <SelectItem value="video">Video</SelectItem>
                  <SelectItem value="presentation">Presentación</SelectItem>
                  <SelectItem value="article">Artículo</SelectItem>
                </SelectContent>
              </Select>

              <div className="relative">
                <Input
                  type="text"
                  placeholder="Buscar recursos..."
                  value={filters.search}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                  className="pl-10"
                />
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
              </div>

              <Button type="submit" className="bg-primary hover:bg-blue-700">
                Buscar
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Resource Grid */}
        {resourcesLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white rounded-lg shadow animate-pulse">
                <div className="p-6 space-y-4">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  <div className="h-10 bg-gray-200 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {resourcesData?.resources.map((resource: any) => (
              <ResourceCard key={resource.id} resource={resource} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {resourcesData && resourcesData.totalPages > 1 && (
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center text-sm text-gray-600">
                  Mostrando página {filters.page} de {resourcesData.totalPages}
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
                    disabled={filters.page >= resourcesData.totalPages}
                    onClick={() => setFilters(prev => ({ ...prev, page: prev.page + 1 }))}
                  >
                    Siguiente
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* User History */}
        {userHistory && userHistory.length > 0 && (
          <Card className="mt-8">
            <CardContent className="p-6">
              <h2 className="text-xl font-semibold text-neutral mb-4">Mi Historial de Recursos</h2>
              <div className="space-y-4">
                {userHistory.slice(0, 5).map((item: any) => (
                  <div key={item.id} className="flex items-center justify-between py-3 border-b last:border-b-0">
                    <div className="flex items-center space-x-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        item.resource.type === 'pdf' ? 'bg-red-100' :
                        item.resource.type === 'video' ? 'bg-red-100' :
                        item.resource.type === 'presentation' ? 'bg-purple-100' :
                        'bg-green-100'
                      }`}>
                        <FileText className={`${
                          item.resource.type === 'pdf' ? 'text-red-600' :
                          item.resource.type === 'video' ? 'text-red-600' :
                          item.resource.type === 'presentation' ? 'text-purple-600' :
                          'text-green-600'
                        }`} size={20} />
                      </div>
                      <div>
                        <h4 className="font-medium text-neutral">{item.resource.title}</h4>
                        <p className="text-sm text-gray-600">
                          {item.accessType === 'download' ? 'Descargado' : 'Visto'} el{' '}
                          {new Date(item.accessedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <Button variant="link" className="text-primary hover:underline text-sm">
                      Ver de nuevo
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}
