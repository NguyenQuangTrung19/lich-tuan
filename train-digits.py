"""Optional offline rebuild: python train-digits.py tmp/mnist.npz

MNIST by Yann LeCun and Corinna Cortes, via Keras
https://storage.googleapis.com/tensorflow/tf-keras-datasets/mnist.npz
Digit model weights: CC BY-SA 3.0 https://creativecommons.org/licenses/by-sa/3.0/
"""
import hashlib
from pathlib import Path
import sys
import numpy as np
import cv2
import torch
from torch import nn
import torch.nn.functional as F

torch.set_num_threads(4)
torch.manual_seed(463)
path = Path(sys.argv[1])
assert hashlib.sha256(path.read_bytes()).hexdigest() == "731c5ac602752760c8e48fbffcf8c3b850d9dc2a2aedcf2cc48468fc17b673d1"
data = np.load(path, allow_pickle=False)
x = torch.from_numpy(data["x_train"]).float().unsqueeze(1) / 255
y = torch.from_numpy(data["y_train"]).long()
# Include handwritten ones with an angled top and horizontal foot.
def serif_ones(count):
    rng = np.random.default_rng(463)
    samples = np.zeros((count, 28, 28), dtype=np.uint8)
    for image in samples:
        slant = rng.integers(-2, 5)
        tip = (14 + slant, 4)
        foot = (14 - slant, 23)
        left = (tip[0] - rng.integers(4, 11), rng.integers(8, 15))
        pen = int(rng.integers(1, 4))
        cv2.polylines(image, [np.array([left, tip, foot],np.int32)], False, 255, pen, cv2.LINE_AA)
        cv2.line(image, (foot[0]-rng.integers(4, 10), rng.integers(21, 25)),
                 (foot[0]+rng.integers(4, 10),rng.integers(21, 25)), 255, pen, cv2.LINE_AA)
    return torch.from_numpy(samples).float().unsqueeze(1)/255

extra = serif_ones(1600)
x = torch.cat([x,extra])
y = torch.cat([y,torch.ones(len(extra),dtype=torch.long)])
net = nn.Sequential(nn.Conv2d(1, 8, 3), nn.ReLU(), nn.MaxPool2d(2),
                    nn.Conv2d(8, 16, 3), nn.ReLU(), nn.MaxPool2d(2),
                    nn.Flatten(), nn.Linear(256, 40), nn.ReLU(), nn.Linear(40, 10))
opt = torch.optim.AdamW(net.parameters(), lr=.003)
test = F.interpolate(torch.from_numpy(data["x_test"]).float().unsqueeze(1)/255,
                     size=22, mode="bilinear")
for epoch in range(8):
    if epoch == 6:
        opt.param_groups[0]["lr"] = .001
    for ids in torch.randperm(len(x)).split(256):
        batch = x[ids]
        # Include thin strokes, varying width, slant and centering.
        if torch.rand(()) < .4:
            batch = -F.max_pool2d(-batch, 2, 1)
        theta = torch.eye(2, 3).expand(len(ids), -1, -1) + torch.randn(len(ids), 2, 3) * .085
        grid = F.affine_grid(theta, (len(ids), 1, 22, 22), align_corners=False)
        inputs = F.grid_sample(batch, grid, align_corners=False)
        opt.zero_grad()
        F.cross_entropy(net(inputs), y[ids]).backward()
        opt.step()
    with torch.no_grad():
        pred = torch.cat([net(b).argmax(1) for b in test.split(256)])
        print(epoch+1, (pred.numpy()==data["y_test"]).mean(), flush=True)
np.concatenate([p.detach().numpy().ravel() for p in net.parameters()]).astype('<f4').tofile('digits.bin')
