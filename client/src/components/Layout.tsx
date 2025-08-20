import { ReactNode } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BookOpen, Presentation, Search, Bell, LogOut } from "lucide-react";

interface LayoutProps {
  children: ReactNode;
  isTeacher?: boolean;
}

export default function Layout({ children, isTeacher = false }: LayoutProps) {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation Header */}
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className={`w-8 h-8 ${isTeacher ? 'bg-secondary' : 'bg-primary'} rounded-full flex items-center justify-center`}>
                {isTeacher ? (
                  <Presentation className="text-white text-sm" size={16} />
                ) : (
                  <BookOpen className="text-white text-sm" size={16} />
                )}
              </div>
              <span className="ml-3 text-xl font-semibold text-neutral">
                {isTeacher ? "Panel Docente" : "Biblioteca Digital"}
              </span>
            </div>
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Input
                  type="text"
                  placeholder="Buscar recursos..."
                  className="w-64 pl-10 pr-4 py-2"
                />
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
              </div>
              <Button variant="ghost" size="sm" className="p-2 text-gray-600 hover:text-primary">
                <Bell size={20} />
              </Button>
              <div className="flex items-center space-x-2">
                {user?.profileImageUrl ? (
                  <img
                    src={user.profileImageUrl}
                    alt="Profile"
                    className="w-8 h-8 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-8 h-8 bg-gray-300 rounded-full"></div>
                )}
                <span className="text-sm font-medium text-neutral">
                  {user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : user?.email}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => window.location.href = "/api/logout"}
                  className="text-sm text-gray-600 hover:text-primary"
                >
                  <LogOut size={16} />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main>{children}</main>

      {/* Footer */}
      <footer className="bg-white border-t mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center mb-4">
                <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                  <BookOpen className="text-white text-sm" size={16} />
                </div>
                <span className="ml-3 text-lg font-semibold text-neutral">Biblioteca Digital</span>
              </div>
              <p className="text-gray-600 text-sm">
                Plataforma educativa para el acceso y gestión de recursos académicos.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-neutral mb-4">Enlaces Útiles</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li><a href="#" className="hover:text-primary">Ayuda y Soporte</a></li>
                <li><a href="#" className="hover:text-primary">Términos de Uso</a></li>
                <li><a href="#" className="hover:text-primary">Privacidad</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-neutral mb-4">Contacto</h4>
              <p className="text-sm text-gray-600">soporte@biblioteca.edu</p>
              <p className="text-sm text-gray-600">+34 123 456 789</p>
            </div>
          </div>
          <div className="border-t pt-6 mt-6">
            <p className="text-center text-sm text-gray-600">
              © 2024 Biblioteca Digital. Todos los derechos reservados.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
