# Use Nginx as base image
FROM nginx:alpine

# Copy static files to nginx serve directory
COPY index.html /usr/share/nginx/html/

# Copy nginx configuration to replace the default configuration
COPY default.conf /etc/nginx/conf.d/default.conf

# Expose port 80
EXPOSE 80

# Start nginx
CMD ["nginx", "-g", "daemon off;"]

# Force rebuild marker v23 - fixed upload limit configuration
# This line ensures Docker rebuilds the image when this file changes