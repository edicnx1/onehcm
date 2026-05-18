using Minio;
using Minio.DataModel.Args;
using Serilog;

namespace Seeg.Api.Storage;

public sealed class MinioOptions
{
    public string Endpoint   { get; set; } = "localhost:9000";
    public string AccessKey  { get; set; } = "minioadmin";
    public string SecretKey  { get; set; } = "minioadmin";
    public bool   UseSsl     { get; set; } = false;
    public string Bucket     { get; set; } = "seeg-payslips";
}

public sealed class MinioStorage
{
    readonly MinioOptions _opts;
    readonly IMinioClient _client;
    public string Bucket => _opts.Bucket;

    public MinioStorage(MinioOptions opts)
    {
        _opts = opts;
        _client = new MinioClient()
            .WithEndpoint(opts.Endpoint)
            .WithCredentials(opts.AccessKey, opts.SecretKey)
            .WithSSL(opts.UseSsl)
            .Build();
    }

    public async Task EnsureBucketAsync()
    {
        var exists = await _client.BucketExistsAsync(new BucketExistsArgs().WithBucket(_opts.Bucket));
        if (!exists) await _client.MakeBucketAsync(new MakeBucketArgs().WithBucket(_opts.Bucket));
    }

    public async Task PutAsync(string bucket, string key, Stream body, string contentType)
    {
        await EnsureBucketAsync();
        await _client.PutObjectAsync(new PutObjectArgs()
            .WithBucket(bucket).WithObject(key).WithStreamData(body)
            .WithObjectSize(body.Length).WithContentType(contentType));
    }

    public Task<string> PresignGetAsync(string bucket, string key, TimeSpan ttl)
        => _client.PresignedGetObjectAsync(new PresignedGetObjectArgs()
            .WithBucket(bucket).WithObject(key).WithExpiry((int)ttl.TotalSeconds));

    public async Task GetAsync(string bucket, string key, Action<Stream> writer)
    {
        // Minio SDK 6.x : le callback synchrone Action<Stream> ne fonctionne plus correctement.
        // On utilise l'overload async pour garantir que le stream est lu avant d'être disposé.
        await _client.GetObjectAsync(new GetObjectArgs()
            .WithBucket(bucket).WithObject(key)
            .WithCallbackStream(async (s, ct) =>
            {
                var ms = new MemoryStream();
                await s.CopyToAsync(ms, ct);
                ms.Position = 0;
                writer(ms);
            }));
    }

    /// <summary>
    /// Télécharge un objet MinIO dans un MemoryStream prêt à l'emploi.
    /// Retourne null si l'objet n'existe pas.
    /// </summary>
    public async Task<MemoryStream?> GetStreamAsync(string bucket, string key)
    {
        var ms = new MemoryStream();
        try
        {
            await _client.GetObjectAsync(new GetObjectArgs()
                .WithBucket(bucket).WithObject(key)
                // Minio SDK 6.x : callback async obligatoire pour lire le stream avant qu'il soit disposé
                .WithCallbackStream(async (s, ct) => await s.CopyToAsync(ms, ct)));
            ms.Position = 0;
            return ms;
        }
        catch (Exception ex)
        {
            Log.Warning("Error fetching object {Key} from bucket {Bucket}: {Message}", key, bucket, ex.Message);
            await ms.DisposeAsync();
            return null;
        }
    }

    /// <summary>
    /// Supprime un objet du stockage MinIO.
    /// </summary>
    public async Task DeleteAsync(string bucket, string key)
    {
        await _client.RemoveObjectAsync(new RemoveObjectArgs()
            .WithBucket(bucket).WithObject(key));
    }
}
