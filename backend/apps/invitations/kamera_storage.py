"""Where Kamera Tamu's photos live: signed links for the phone to upload to and
the couple to view from, so the photos never pass through this server.

- R2 (production): a private Cloudflare R2 bucket (settings.KAMERA_R2_*). Upload
  links are presigned PUTs that pin the content type and the exact length.
- Local (development and tests, when R2 isn't configured): the same flow against
  /api/kamera-local/<token>/, files in MEDIA_ROOT/kamera/. Never in production:
  available() is False there until R2 is set.

Every function takes a storage key such as 'kamera/12/<uuid>.jpg'."""
from functools import lru_cache
from pathlib import Path

from django.conf import settings
from django.core import signing

UPLOAD_TTL = 15 * 60    # seconds a phone has to start its upload
VIEW_TTL = 60 * 60      # seconds the couple's album links stay valid
_SALT = 'kamera-local'


def r2_configured():
    return all((settings.KAMERA_R2_ENDPOINT, settings.KAMERA_R2_ACCESS_KEY_ID,
                settings.KAMERA_R2_SECRET_ACCESS_KEY, settings.KAMERA_R2_BUCKET))


def available():
    """Kamera Tamu may run: R2 is set, or this is development / a test run."""
    return r2_configured() or settings.DEBUG or getattr(settings, 'TESTING', False)


@lru_cache(maxsize=1)
def _client():
    import boto3
    from botocore.config import Config
    return boto3.client(
        's3', endpoint_url=settings.KAMERA_R2_ENDPOINT, region_name='auto',
        aws_access_key_id=settings.KAMERA_R2_ACCESS_KEY_ID,
        aws_secret_access_key=settings.KAMERA_R2_SECRET_ACCESS_KEY,
        config=Config(signature_version='s3v4', retries={'max_attempts': 3}),
    )


def _local_path(key):
    root = (Path(settings.MEDIA_ROOT) / 'kamera-store').resolve()
    path = (root / key).resolve()
    if root not in path.parents:
        raise ValueError('bad key')
    return path


def _local_url(payload):
    return f"/api/kamera-local/{signing.dumps(payload, salt=_SALT, compress=True)}/"


def read_local_token(token, max_age):
    return signing.loads(token, salt=_SALT, max_age=max_age)


def upload_link(key, length, content_type='image/jpeg'):
    """{'url', 'headers'}: what the phone PUTs the file to, with these headers."""
    headers = {'Content-Type': content_type}
    if r2_configured():
        url = _client().generate_presigned_url(
            'put_object', ExpiresIn=UPLOAD_TTL,
            Params={'Bucket': settings.KAMERA_R2_BUCKET, 'Key': key,
                    'ContentType': content_type, 'ContentLength': length})
        return {'url': url, 'headers': headers}
    return {'url': _local_url({'k': key, 'op': 'put', 'len': length, 'ct': content_type}), 'headers': headers}


def view_link(key):
    if r2_configured():
        return _client().generate_presigned_url(
            'get_object', ExpiresIn=VIEW_TTL, Params={'Bucket': settings.KAMERA_R2_BUCKET, 'Key': key})
    return _local_url({'k': key, 'op': 'get'})


def size(key):
    """The stored object's size in bytes, or None if it isn't there."""
    if r2_configured():
        from botocore.exceptions import ClientError
        try:
            return _client().head_object(Bucket=settings.KAMERA_R2_BUCKET, Key=key)['ContentLength']
        except ClientError:
            return None
    path = _local_path(key)
    return path.stat().st_size if path.is_file() else None


def read(key, limit):
    """The object's bytes, if it is at most `limit` long (else None)."""
    if r2_configured():
        from botocore.exceptions import ClientError
        try:
            body = _client().get_object(Bucket=settings.KAMERA_R2_BUCKET, Key=key)['Body']
        except ClientError:
            return None
        data = body.read(limit + 1)
        return data if len(data) <= limit else None
    path = _local_path(key)
    if not path.is_file() or path.stat().st_size > limit:
        return None
    return path.read_bytes()


def delete(keys):
    keys = [k for k in keys if k]
    if not keys:
        return
    if r2_configured():
        for i in range(0, len(keys), 1000):   # the S3 API's batch limit
            _client().delete_objects(Bucket=settings.KAMERA_R2_BUCKET,
                                     Delete={'Objects': [{'Key': k} for k in keys[i:i + 1000]], 'Quiet': True})
        return
    for key in keys:
        _local_path(key).unlink(missing_ok=True)


def write_local(key, data):
    path = _local_path(key)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
