import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { CloudUpload, X } from "lucide-react";

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function UploadModal({ isOpen, onClose }: UploadModalProps) {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    type: "",
    isPublic: true,
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!selectedFile) {
        throw new Error("Por favor selecciona un archivo");
      }

      if (!formData.title || !formData.category || !formData.type) {
        throw new Error("Por favor completa todos los campos requeridos");
      }

      const form = new FormData();
      form.append("file", selectedFile);
      form.append("title", formData.title);
      form.append("description", formData.description);
      form.append("category", formData.category);
      form.append("type", formData.type);
      form.append("isPublic", formData.isPublic.toString());

      const response = await fetch("/api/resources", {
        method: "POST",
        body: form,
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(`${response.status}: ${response.statusText}`);
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/resources/my"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/stats"] });
      toast({
        title: "Éxito",
        description: "Recurso subido correctamente",
      });
      resetForm();
      onClose();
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
        description: error.message || "No se pudo subir el recurso",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      category: "",
      type: "",
      isPublic: true,
    });
    setSelectedFile(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      
      // Auto-detect type based on file extension
      const extension = file.name.split('.').pop()?.toLowerCase();
      if (extension) {
        if (['pdf'].includes(extension)) {
          setFormData(prev => ({ ...prev, type: 'pdf' }));
        } else if (['mp4', 'avi', 'mov'].includes(extension)) {
          setFormData(prev => ({ ...prev, type: 'video' }));
        } else if (['ppt', 'pptx'].includes(extension)) {
          setFormData(prev => ({ ...prev, type: 'presentation' }));
        } else if (['doc', 'docx', 'txt'].includes(extension)) {
          setFormData(prev => ({ ...prev, type: 'article' }));
        }
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    uploadMutation.mutate();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-screen overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-neutral">Subir Nuevo Recurso</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="title" className="block text-sm font-medium text-neutral mb-2">
              Título del Recurso *
            </Label>
            <Input
              id="title"
              type="text"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Ej: Introducción a la Física Cuántica"
              required
            />
          </div>

          <div>
            <Label htmlFor="description" className="block text-sm font-medium text-neutral mb-2">
              Descripción
            </Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Describe brevemente el contenido del recurso..."
              rows={4}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="block text-sm font-medium text-neutral mb-2">
                Categoría *
              </Label>
              <Select value={formData.category} onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar categoría" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mathematics">Matemáticas</SelectItem>
                  <SelectItem value="history">Historia</SelectItem>
                  <SelectItem value="programming">Programación</SelectItem>
                  <SelectItem value="sciences">Ciencias</SelectItem>
                  <SelectItem value="literature">Literatura</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label className="block text-sm font-medium text-neutral mb-2">
                Tipo de Recurso *
              </Label>
              <Select value={formData.type} onValueChange={(value) => setFormData(prev => ({ ...prev, type: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pdf">PDF</SelectItem>
                  <SelectItem value="video">Video</SelectItem>
                  <SelectItem value="presentation">Presentación</SelectItem>
                  <SelectItem value="article">Artículo</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label className="block text-sm font-medium text-neutral mb-2">
              Archivo *
            </Label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-secondary transition-colors">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CloudUpload className="text-gray-400 text-2xl" size={32} />
              </div>
              <p className="text-lg font-medium text-neutral mb-2">
                {selectedFile ? selectedFile.name : "Arrastra tu archivo aquí"}
              </p>
              <p className="text-sm text-gray-600 mb-4">
                {selectedFile 
                  ? `${(selectedFile.size / 1024 / 1024).toFixed(1)} MB` 
                  : "o haz clic para seleccionar"
                }
              </p>
              <input
                type="file"
                onChange={handleFileChange}
                className="hidden"
                accept=".pdf,.ppt,.pptx,.mp4,.avi,.doc,.docx"
                id="file-upload"
              />
              <Button
                type="button"
                onClick={() => document.getElementById('file-upload')?.click()}
                className="bg-secondary text-white hover:bg-green-700 transition-colors"
              >
                Seleccionar Archivo
              </Button>
              <p className="text-xs text-gray-500 mt-2">
                Máximo 100MB • PDF, PPT, MP4, DOC
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <Checkbox
              id="public-resource"
              checked={formData.isPublic}
              onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isPublic: checked === true }))}
            />
            <Label htmlFor="public-resource" className="text-sm text-neutral">
              Hacer público para todos los estudiantes
            </Label>
          </div>

          <div className="flex justify-end space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                resetForm();
                onClose();
              }}
              disabled={uploadMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-secondary text-white hover:bg-green-700 transition-colors"
              disabled={uploadMutation.isPending}
            >
              {uploadMutation.isPending ? "Subiendo..." : "Subir Recurso"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
