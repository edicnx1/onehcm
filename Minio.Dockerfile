FROM minio/minio:latest
# On ne fixe pas de port console spécifique, on laisse MinIO gérer la redirection via les variables d'env
CMD ["server", "/data", "--address", ":9001", "--console-address", ":9000"]
