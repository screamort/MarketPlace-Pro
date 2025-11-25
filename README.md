# MarketPlace Pro - Plateforme de vente de biens entre particuliers

## Description du projet

Ce projet consiste en la réalisation d'une plateforme web complète de vente de biens entre particuliers, en utilisant la conteneurisation (Docker) et l'orchestration (Kubernetes via Minikube).

## Architecture

L'application est structurée en architecture 3-tiers :

1. **Front-end** : Interface web responsive (React + HTML/CSS/JS)
2. **Back-end API** : Service REST (Node.js/Express)
3. **Base de données** : PostgreSQL

## Infrastructure

Chaque brique est :
- Conteneurisée avec Docker
- Déployée sur un cluster Kubernetes local via Minikube

### Composants Kubernetes

- Deployments pour assurer la disponibilité des services
- Services pour exposer les pods (ClusterIP / NodePort)
- Ingress pour offrir un point d'entrée unique au site
- ConfigMaps / Secrets pour gérer la configuration
- Volume persistant (PVC) pour la base de données

## Fonctionnalités

### MVP (Minimum Viable Product)

1. Création de compte et authentification
2. Publication d'annonces (titre, description, prix, catégorie, localisation)
3. Consultation et recherche d'annonces
4. Système de messagerie simple entre acheteurs et vendeurs

## Installation et déploiement

### Prérequis

- Docker Desktop
- Minikube
- kubectl

### Déploiement local avec Docker Compose

```bash
docker-compose up -d
```

L'application sera accessible à l'adresse : http://localhost

### Déploiement sur Kubernetes (Minikube)

1. Démarrer Minikube :
```bash
minikube start
```

2. Activer l'ingress controller :
```bash
minikube addons enable ingress
```

3. Construire les images Docker :
```bash
# Dans le répertoire backend
docker build -t leboncoin-backend:latest .

# Dans le répertoire frontend
docker build -t leboncoin-frontend:latest .
```

4. Déployer les composants :
```bash
kubectl apply -f k8s/
```

5. Accéder à l'application :
```bash
minikube service frontend-service -n leboncoin
```

Ou via l'ingress :
```bash
# Récupérer l'IP de Minikube
minikube ip

# Ajouter l'entrée dans le fichier hosts
echo "$(minikube ip) leboncoin.local" | sudo tee -a /etc/hosts

# Accéder à l'application via http://leboncoin.local
```

## Structure du projet

```
├── backend/           # API Node.js/Express
│   ├── server.js      # Point d'entrée de l'API
│   ├── Dockerfile     # Image Docker du backend
│   └── package.json   # Dépendances Node.js
├── frontend/          # Interface web (React)
│   ├── index.html     # Page principale avec application React
│   ├── Dockerfile     # Image Docker du frontend
│   └── nginx.conf     # Configuration Nginx
├── k8s/               # Manifests Kubernetes
│   ├── namespace.yaml # Namespace
│   ├── db.yaml        # Deployment et Service PostgreSQL
│   ├── db-pvc.yaml    # PersistentVolumeClaim pour la BDD
│   ├── backend.yaml   # Deployment et Service backend
│   ├── frontend.yaml  # Deployment et Service frontend
│   └── ingress.yaml   # Ingress controller
├── docker-compose.yml # Orchestration Docker Compose
└── README.md          # Documentation
```

## Technologies utilisées

- **Frontend** : HTML5, CSS3, JavaScript, React
- **Backend** : Node.js, Express.js
- **Base de données** : PostgreSQL
- **Conteneurisation** : Docker
- **Orchestration** : Kubernetes (Minikube)
- **Proxy inverse** : Nginx

## Points clés du projet

1. **Architecture modulaire** : Chaque composant est indépendant et peut être développé/modifié séparément
2. **Scalabilité** : Possibilité d'ajouter des réplicas pour chaque service
3. **Persistance des données** : Utilisation de volumes persistants pour la base de données
4. **Sécurité** : Authentification par tokens JWT
5. **Déploiement simplifié** : Fichiers de configuration pour Docker Compose et Kubernetes

## Améliorations possibles

- Ajout de tests unitaires et d'intégration
- Implémentation d'un système de mise en ligne d'images
- Ajout de fonctionnalités de filtrage avancé
- Mise en place d'un système de notation/commentaires
- Intégration d'une carte pour la géolocalisation