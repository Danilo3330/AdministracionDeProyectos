import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BookOpen } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center p-4">
      <Card className="max-w-md w-full shadow-2xl">
        <CardContent className="p-8">
          {/* Logo Area */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
              <BookOpen className="text-white text-2xl" size={32} />
            </div>
            <h1 className="text-2xl font-bold text-neutral">Biblioteca Digital</h1>
            <p className="text-gray-600 mt-2">Sistema de Recursos Educativos</p>
          </div>

          {/* Login Section */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-neutral mb-6">Acceder al Sistema</h2>
            <p className="text-gray-600 text-sm mb-6">
              Inicia sesión para acceder a todos los recursos educativos disponibles.
            </p>
            
            <Button 
              onClick={() => window.location.href = "/api/login"} 
              className="w-full bg-primary text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
              size="lg"
            >
              Iniciar Sesión
            </Button>
            
            <div className="mt-6 text-center">
              <p className="text-sm text-gray-600">
                ¿Eres estudiante o docente? El sistema asignará tu rol automáticamente.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
