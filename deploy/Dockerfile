FROM nginx:alpine

# Configuração do site (SPA + PWA)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Build estático já gerado (vite build) — copiado a partir do contexto ../dist
COPY dist/ /usr/share/nginx/html/

EXPOSE 80
