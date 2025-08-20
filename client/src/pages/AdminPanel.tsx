import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import Layout from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { User, Settings, Shield, Users } from "lucide-react";

export default function AdminPanel() {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();

  const { data: allUsers, isLoading } = useQuery<Array<{
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    createdAt: string;
  }>>({
    queryKey: ["/api/users"],
    enabled: isAuthenticated && user?.role === 'admin',
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      await apiRequest("PATCH", `/api/auth/user/${userId}/role`, { role });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({
        title: "Éxito",
        description: "Rol actualizado correctamente",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "No se pudo actualizar el rol",
        variant: "destructive",
      });
    },
  });

  if (!isAuthenticated || user?.role !== 'admin') {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto px-4 py-8">
          <Card>
            <CardContent className="p-8 text-center">
              <Shield className="mx-auto mb-4 text-red-500" size={48} />
              <h2 className="text-2xl font-bold text-neutral mb-2">Acceso Denegado</h2>
              <p className="text-gray-600">Solo los administradores pueden acceder a este panel.</p>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  const getRoleBadge = (role: string) => {
    const colors = {
      admin: "bg-red-100 text-red-800",
      teacher: "bg-blue-100 text-blue-800", 
      student: "bg-green-100 text-green-800"
    };
    
    const labels = {
      admin: "Administrador",
      teacher: "Docente",
      student: "Estudiante"
    };
    
    return (
      <Badge className={`${colors[role as keyof typeof colors] || colors.student} text-xs px-2 py-1 rounded-full`}>
        {labels[role as keyof typeof labels] || role}
      </Badge>
    );
  };

  return (
    <Layout isAdmin>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-neutral mb-2">Panel de Administración</h1>
          <p className="text-gray-600">Gestiona usuarios y asigna roles en la plataforma</p>
        </div>

        {/* Admin Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-red-500 rounded-lg flex items-center justify-center">
                  <Shield className="text-white" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Administradores</p>
                  <p className="text-2xl font-bold text-neutral">
                    {allUsers?.filter(u => u.role === 'admin').length || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                  <Settings className="text-white" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Docentes</p>
                  <p className="text-2xl font-bold text-neutral">
                    {allUsers?.filter(u => u.role === 'teacher').length || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                  <Users className="text-white" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Estudiantes</p>
                  <p className="text-2xl font-bold text-neutral">
                    {allUsers?.filter(u => u.role === 'student').length || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Users Management */}
        <Card>
          <CardContent className="p-6">
            <h2 className="text-xl font-semibold text-neutral mb-4">Gestión de Usuarios</h2>
            
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Usuario</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Email</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Rol Actual</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Fecha Registro</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    [...Array(5)].map((_, i) => (
                      <tr key={i} className="border-b">
                        <td className="py-4 px-4">
                          <div className="animate-pulse flex items-center space-x-3">
                            <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                            <div className="space-y-2">
                              <div className="h-4 bg-gray-200 rounded w-32"></div>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4"><div className="h-4 bg-gray-200 rounded w-48"></div></td>
                        <td className="py-4 px-4"><div className="h-6 bg-gray-200 rounded w-16"></div></td>
                        <td className="py-4 px-4"><div className="h-4 bg-gray-200 rounded w-20"></div></td>
                        <td className="py-4 px-4"><div className="h-8 bg-gray-200 rounded w-24"></div></td>
                      </tr>
                    ))
                  ) : allUsers?.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-500">
                        No hay usuarios registrados
                      </td>
                    </tr>
                  ) : (
                    allUsers?.map((userItem) => (
                      <tr key={userItem.id} className="border-b hover:bg-gray-50">
                        <td className="py-4 px-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                              <User className="text-gray-400" size={20} />
                            </div>
                            <div>
                              <h4 className="font-medium text-neutral">
                                {userItem.firstName && userItem.lastName 
                                  ? `${userItem.firstName} ${userItem.lastName}`.trim()
                                  : 'Usuario'}
                              </h4>
                              <p className="text-sm text-gray-600">ID: {userItem.id.slice(0, 8)}...</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <span className="text-sm text-gray-600">{userItem.email}</span>
                        </td>
                        <td className="py-4 px-4">
                          {getRoleBadge(userItem.role)}
                        </td>
                        <td className="py-4 px-4">
                          <span className="text-sm text-gray-600">
                            {new Date(userItem.createdAt).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          {userItem.role !== 'admin' && userItem.id !== user?.id && (
                            <div className="flex items-center space-x-2">
                              {userItem.role === 'student' ? (
                                <Button
                                  onClick={() => updateRoleMutation.mutate({ userId: userItem.id, role: 'teacher' })}
                                  disabled={updateRoleMutation.isPending}
                                  className="bg-blue-500 text-white hover:bg-blue-600 text-xs px-3 py-1"
                                  size="sm"
                                >
                                  Hacer Docente
                                </Button>
                              ) : (
                                <Button
                                  onClick={() => updateRoleMutation.mutate({ userId: userItem.id, role: 'student' })}
                                  disabled={updateRoleMutation.isPending}
                                  className="bg-gray-500 text-white hover:bg-gray-600 text-xs px-3 py-1"
                                  size="sm"
                                >
                                  Quitar Docente
                                </Button>
                              )}
                            </div>
                          )}
                          {userItem.id === user?.id && (
                            <span className="text-xs text-gray-500">Eres tú</span>
                          )}
                          {userItem.role === 'admin' && userItem.id !== user?.id && (
                            <span className="text-xs text-red-500">Admin</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}